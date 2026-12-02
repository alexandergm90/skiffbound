Pod::Spec.new do |s|
  s.name = 'SaltwaterStore'
  s.version = '1.0.0'
  s.summary = 'Skiffbound in-app purchases'
  s.author = 'Charged Games'
  s.homepage = 'https://developer.apple.com/storekit/'
  s.license = { :type => 'Proprietary' }
  s.source = { :path => '.' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'StoreKit'
  s.source_files = '**/*.swift'
end