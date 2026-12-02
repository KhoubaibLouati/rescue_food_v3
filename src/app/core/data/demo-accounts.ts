import type { DemoAccountInput } from '../services/demo-account.service';

export const DEMO_ACCOUNTS: readonly DemoAccountInput[] = [
  {
    role: 'admin',
    name: 'Admin de démonstration',
    email: 'admin.demo@example.com',
    password: 'FoodRescueDemoAdmin!2026',
  },
  {
    role: 'donor',
    name: 'Donateur de démonstration',
    email: 'donor.demo@example.com',
    password: 'FoodRescueDemoDonor!2026',
  },
  {
    role: 'association',
    name: 'Association de démonstration',
    email: 'association.demo@example.com',
    password: 'FoodRescueDemoAssoc!2026',
  },
];
