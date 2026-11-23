import { Offer } from '../models/offer.model';
import { Reservation } from '../models/reservation.model';
import { User } from '../models/user.model';
import { hoursFromNow } from '../utils/date.utils';

/**
 * FAKE DATA used while there is no database.
 * Later, this file disappears and the services read from Supabase instead.
 *
 * Demo accounts (also shown on the login page):
 *   admin        admin@rescuefood.tn      / admin123
 *   donor        fournil@demo.tn          / demo123
 *   association  sourire@demo.tn          / demo123
 */
export interface SeedData {
  users: User[];
  offers: Offer[];
  reservations: Reservation[];
}

const IMG = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;
const MAPS = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

export function createSeedData(): SeedData {
  const created = hoursFromNow(-72);

  const users: User[] = [
    { id: 'u-admin', email: 'admin@rescuefood.tn', password: 'admin123', role: 'admin', name: 'Équipe Food Rescue', phone: '+216 70 000 000', address: 'Avenue Habib Bourguiba', city: 'Tunis', businessType: 'Administration', active: true, createdAt: created },
    { id: 'u-fournil', email: 'fournil@demo.tn', password: 'demo123', role: 'donor', name: 'Boulangerie Le Fournil', phone: '+216 72 111 111', address: '12 Rue de la Corniche', city: 'Bizerte', businessType: 'Boulangerie', active: true, createdAt: created },
    { id: 'u-yasmine', email: 'yasmine@demo.tn', password: 'demo123', role: 'donor', name: 'Restaurant Dar El Yasmine', phone: '+216 71 222 222', address: '5 Rue de Marseille', city: 'Tunis', businessType: 'Restaurant', active: true, createdAt: created },
    { id: 'u-primeur', email: 'primeur@demo.tn', password: 'demo123', role: 'donor', name: 'Primeur Plus', phone: '+216 72 333 333', address: '40 Avenue de l’Indépendance', city: 'Bizerte', businessType: 'Supermarché', active: true, createdAt: created },
    { id: 'u-delices', email: 'delices@demo.tn', password: 'demo123', role: 'donor', name: 'Pâtisserie Les Délices', phone: '+216 71 444 444', address: '8 Rue de Carthage', city: 'Tunis', businessType: 'Pâtisserie', active: true, createdAt: created },
    { id: 'u-sourire', email: 'sourire@demo.tn', password: 'demo123', role: 'association', name: 'Association Sourire Solidaire', phone: '+216 72 555 555', address: '3 Rue Ibn Khaldoun', city: 'Bizerte', businessType: 'Aide alimentaire', active: true, createdAt: created },
    { id: 'u-partage', email: 'partage@demo.tn', password: 'demo123', role: 'association', name: 'Croissant du Partage', phone: '+216 71 666 666', address: '21 Rue de Palestine', city: 'Tunis', businessType: 'Aide aux familles', active: true, createdAt: created },
  ];

  const offers: Offer[] = [
    { id: 'o-1', donorId: 'u-fournil', title: 'Pain et viennoiseries du jour', description: 'Baguettes, croissants et pains au chocolat de la journée, invendus mais parfaitement bons. À récupérer avant la fermeture.', category: 'bakery', imageUrl: IMG('photo-1509440159596-0249088772ff'), totalQuantity: 30, availableQuantity: 30, pickupDeadline: hoursFromNow(5), mapsUrl: MAPS('Bizerte corniche'), city: 'Bizerte', status: 'open', createdAt: hoursFromNow(-2) },
    { id: 'o-2', donorId: 'u-yasmine', title: 'Couscous et plats cuisinés', description: 'Plats du midi en barquettes individuelles : couscous aux légumes, ragoût et salade. Conservation au frais.', category: 'meals', imageUrl: IMG('photo-1504674900247-0877df9cc836'), totalQuantity: 25, availableQuantity: 15, pickupDeadline: hoursFromNow(3), mapsUrl: MAPS('Rue de Marseille Tunis'), city: 'Tunis', status: 'open', createdAt: hoursFromNow(-4) },
    { id: 'o-3', donorId: 'u-primeur', title: 'Cageots de légumes frais', description: 'Tomates, courgettes et poivrons un peu abîmés mais très bons à cuisiner. Idéal pour les repas collectifs.', category: 'produce', imageUrl: IMG('photo-1542838132-92c53300491e'), totalQuantity: 40, availableQuantity: 40, pickupDeadline: hoursFromNow(20), mapsUrl: MAPS('Avenue de l’Indépendance Bizerte'), city: 'Bizerte', status: 'open', createdAt: hoursFromNow(-1) },
    { id: 'o-4', donorId: 'u-primeur', title: 'Yaourts et fromages proches de la date', description: 'Produits laitiers dont la date limite approche (encore 3 jours). Conservation obligatoire au réfrigérateur.', category: 'dairy', imageUrl: IMG('photo-1488477181946-6428a0291777'), totalQuantity: 60, availableQuantity: 40, pickupDeadline: hoursFromNow(30), mapsUrl: MAPS('Avenue de l’Indépendance Bizerte'), city: 'Bizerte', status: 'open', createdAt: hoursFromNow(-6) },
    { id: 'o-5', donorId: 'u-delices', title: 'Gâteaux de la vitrine', description: 'Assortiment de gâteaux et tartes de la journée.', category: 'bakery', imageUrl: IMG('photo-1578985545062-69928b1d9587'), totalQuantity: 20, availableQuantity: 20, pickupDeadline: hoursFromNow(6), mapsUrl: MAPS('Rue de Carthage Tunis'), city: 'Tunis', status: 'open', createdAt: hoursFromNow(-1) },
    { id: 'o-6', donorId: 'u-yasmine', title: 'Sandwichs et salades', description: 'Sandwichs, salades composées et fruits coupés préparés ce matin.', category: 'meals', imageUrl: IMG('photo-1512621776951-a57141f2eefd'), totalQuantity: 18, availableQuantity: 18, pickupDeadline: hoursFromNow(2), mapsUrl: MAPS('Rue de Marseille Tunis'), city: 'Tunis', status: 'open', createdAt: hoursFromNow(-1) },
    { id: 'o-7', donorId: 'u-primeur', title: 'Fruits de saison', description: 'Oranges, clémentines et pommes : calibre irrégulier mais excellent goût.', category: 'produce', imageUrl: IMG('photo-1610832958506-aa56368176cf'), totalQuantity: 50, availableQuantity: 50, pickupDeadline: hoursFromNow(48), mapsUrl: MAPS('Avenue de l’Indépendance Bizerte'), city: 'Bizerte', status: 'open', createdAt: hoursFromNow(-3) },
    { id: 'o-8', donorId: 'u-fournil', title: 'Pain d’hier', description: 'Pain de la veille, idéal pour les repas du soir.', category: 'bakery', imageUrl: IMG('photo-1509440159596-0249088772ff'), totalQuantity: 15, availableQuantity: 5, pickupDeadline: hoursFromNow(-2), mapsUrl: MAPS('Bizerte corniche'), city: 'Bizerte', status: 'open', createdAt: hoursFromNow(-30) },
  ];

  // Quantities above are consistent with these reservations
  // (available = total - quantities of pending / confirmed / collected reservations).
  const reservations: Reservation[] = [
    { id: 'r-1', offerId: 'o-2', associationId: 'u-sourire', quantity: 10, status: 'pending', message: 'Pour le repas de nos 10 familles ce soir.', createdAt: hoursFromNow(-1), updatedAt: hoursFromNow(-1) },
    { id: 'r-2', offerId: 'o-4', associationId: 'u-partage', quantity: 20, status: 'confirmed', message: '', createdAt: hoursFromNow(-5), updatedAt: hoursFromNow(-4) },
    { id: 'r-3', offerId: 'o-8', associationId: 'u-sourire', quantity: 10, status: 'collected', message: '', createdAt: hoursFromNow(-28), updatedAt: hoursFromNow(-26) },
  ];

  return { users, offers, reservations };
}
