import type { User, Fund, Portfolio } from '../types'

export function seedUser(): User {
  return { id: 'u1', name: 'Aarav Shah', tier: 'premier', credits: 0 }
}

export function seedFunds(): Fund[] {
  return [
    { id: 'f1', name: 'Axis Bluechip Fund', category: 'equity', nav: 52.34, navDate: 0 },
    { id: 'f2', name: 'Mirae Asset Large Cap', category: 'equity', nav: 89.12, navDate: 0 },
    { id: 'f3', name: 'HDFC Balanced Advantage', category: 'hybrid', nav: 310.45, navDate: 0 },
    { id: 'f4', name: 'ICICI Pru Corporate Bond', category: 'debt', nav: 26.78, navDate: 0 },
    { id: 'f5', name: 'Nippon India Liquid Fund', category: 'liquid', nav: 4821.50, navDate: 0 },
    { id: 'f6', name: 'Parag Parikh Flexi Cap', category: 'equity', nav: 71.23, navDate: 0 },
  ]
}

export function seedPortfolios(): Portfolio[] {
  return [
    {
      id: 'p1',
      name: 'Conservative Wealth',
      risk: 'conservative',
      allocation: [
        { fundId: 'f3', weight: 0.40 },
        { fundId: 'f4', weight: 0.35 },
        { fundId: 'f5', weight: 0.25 },
      ],
    },
    {
      id: 'p2',
      name: 'Balanced Growth',
      risk: 'balanced',
      allocation: [
        { fundId: 'f1', weight: 0.30 },
        { fundId: 'f2', weight: 0.25 },
        { fundId: 'f3', weight: 0.20 },
        { fundId: 'f4', weight: 0.25 },
      ],
    },
    {
      id: 'p3',
      name: 'Aggressive Alpha',
      risk: 'aggressive',
      allocation: [
        { fundId: 'f1', weight: 0.30 },
        { fundId: 'f2', weight: 0.30 },
        { fundId: 'f6', weight: 0.40 },
      ],
    },
  ]
}
