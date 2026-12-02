import ExpoModulesCore
import StoreKit

// Every product the game sells. Non-consumables (the Deck Locker, the map pack) are owned through
// StoreKit's verified entitlements. Consumables (coin packs) are credited by the game: their
// transactions stay unfinished until JavaScript has saved the coins and calls `finish`, so a crash
// between payment and saving redelivers the transaction at the next launch instead of losing it.
private let nonConsumables: Set<String> = [
  "games.charged.skiffbound.decklocker",
  "games.charged.skiffbound.kelpreach",
]
private let consumables: Set<String> = [
  "games.charged.skiffbound.coins.small",
  "games.charged.skiffbound.coins.medium",
  "games.charged.skiffbound.coins.large",
]
private let allProducts = nonConsumables.union(consumables)

private func owned() async -> [String] {
  var ids: [String] = []
  for await result in StoreKit.Transaction.currentEntitlements {
    if case .verified(let transaction) = result,
       nonConsumables.contains(transaction.productID),
       transaction.productType == .nonConsumable,
       transaction.revocationDate == nil {
      ids.append(transaction.productID)
    }
  }
  return ids
}

/** Verified coin pack transactions the game has not credited yet. */
private func pendingCredits() async -> [[String: String]] {
  var list: [[String: String]] = []
  for await result in StoreKit.Transaction.unfinished {
    if case .verified(let transaction) = result,
       consumables.contains(transaction.productID),
       transaction.revocationDate == nil {
      list.append(["id": String(transaction.id), "productID": transaction.productID])
    }
  }
  return list
}

public final class SaltwaterStoreModule: Module {
  private var listener: Task<Void, Never>?

  private func receive(_ result: VerificationResult<StoreKit.Transaction>) async {
    guard case .verified(let transaction) = result, allProducts.contains(transaction.productID) else { return }
    if consumables.contains(transaction.productID) {
      // Left unfinished on purpose: the game credits it, then calls finish().
      sendEvent("creditsReady", [:])
    } else {
      sendEvent("ownershipChanged", [:])
      await transaction.finish()
    }
  }

  public func definition() -> ModuleDefinition {
    Name("SaltwaterStore")
    Events("ownershipChanged", "creditsReady")
    OnCreate {
      self.listener = Task { [weak self] in
        await withTaskGroup(of: Void.self) { group in
          group.addTask { [weak self] in
            for await value in StoreKit.Transaction.updates {
              guard !Task.isCancelled else { return }
              await self?.receive(value)
            }
          }
          for await value in StoreKit.Transaction.unfinished {
            guard !Task.isCancelled else { break }
            await self?.receive(value)
          }
        }
      }
    }
    OnDestroy { self.listener?.cancel() }

    AsyncFunction("owned") { () async -> [String] in await owned() }
    AsyncFunction("pendingCredits") { () async -> [[String: String]] in await pendingCredits() }
    /** Storefront prices by product ID; products missing from the storefront are left out. */
    AsyncFunction("prices") { () async throws -> [String: String] in
      let items = try await Product.products(for: Array(allProducts))
      var prices: [String: String] = [:]
      for item in items { prices[item.id] = item.displayPrice }
      return prices
    }
    AsyncFunction("buy") { (productID: String) async throws -> String in
      guard allProducts.contains(productID) else { return "unavailable" }
      if nonConsumables.contains(productID), await owned().contains(productID) { return "owned" }
      guard let product = try await Product.products(for: [productID]).first else { return "unavailable" }
      switch try await product.purchase() {
      case .success(let result):
        guard case .verified(let transaction) = result, transaction.productID == productID,
              transaction.revocationDate == nil else { return "unverified" }
        await self.receive(result)
        return consumables.contains(productID) ? "credit" : "owned"
      case .pending: return "pending"
      case .userCancelled: return "cancelled"
      @unknown default: return "unavailable"
      }
    }
    /** Finishes a coin pack transaction once its coins are saved. */
    AsyncFunction("finish") { (transactionID: String) async -> Bool in
      for await result in StoreKit.Transaction.unfinished {
        if case .verified(let transaction) = result, String(transaction.id) == transactionID {
          await transaction.finish()
          return true
        }
      }
      return false
    }
    AsyncFunction("restore") { () async throws -> [String] in
      try await AppStore.sync()
      return await owned()
    }
  }
}
