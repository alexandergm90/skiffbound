import type { Building } from './harbor';

// Metro resolves bundled images from literal requires, including on offline installs.
export const harborArt = {
  market: {
    levels: [
      require('../assets/harbor/market-0.png'),
      require('../assets/harbor/market-1.png'),
      require('../assets/harbor/market-2.png'),
      require('../assets/harbor/market-3.png'),
    ],
    card: require('../assets/harbor/card-market.jpg'),
  },
  smokehouse: {
    levels: [
      require('../assets/harbor/smokehouse-0.png'),
      require('../assets/harbor/smokehouse-1.png'),
      require('../assets/harbor/smokehouse-2.png'),
      require('../assets/harbor/smokehouse-3.png'),
    ],
    card: require('../assets/harbor/card-smokehouse.jpg'),
  },
  inn: {
    levels: [
      require('../assets/harbor/inn-0.png'),
      require('../assets/harbor/inn-1.png'),
      require('../assets/harbor/inn-2.png'),
      require('../assets/harbor/inn-3.png'),
    ],
    card: require('../assets/harbor/card-inn.jpg'),
  },
  lighthouse: {
    levels: [
      require('../assets/harbor/lighthouse-0.png'),
      require('../assets/harbor/lighthouse-1.png'),
      require('../assets/harbor/lighthouse-2.png'),
      require('../assets/harbor/lighthouse-3.png'),
    ],
    card: require('../assets/harbor/card-lighthouse.jpg'),
  },
  chandlery: {
    levels: [
      require('../assets/harbor/chandlery-0.png'),
      require('../assets/harbor/chandlery-1.png'),
      require('../assets/harbor/chandlery-2.png'),
      require('../assets/harbor/chandlery-3.png'),
    ],
    card: require('../assets/harbor/card-chandlery.jpg'),
  },
} satisfies Record<Building, { levels: [number, number, number, number]; card: number }>;
