const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/genesis-eats';

const EventSchema = new mongoose.Schema({
  name: { type: String, required: true },
  date: { type: Date, required: true },
  isActive: { type: Boolean, default: true },
  requirePayment: { type: Boolean, default: true },
  showImages: { type: Boolean, default: true },
  showDescriptions: { type: Boolean, default: true },
  backgroundUrl: { type: String, default: '' },
  useFrostedGlass: { type: Boolean, default: false }
});

const MenuItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  imageUrl: { type: String, required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  isAvailable: { type: Boolean, default: true }
});

const Event = mongoose.models.Event || mongoose.model('Event', EventSchema);
const MenuItem = mongoose.models.MenuItem || mongoose.model('MenuItem', MenuItemSchema);

const IMGS = {
  soup: 'https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=2070&auto=format&fit=crop',
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=2070&auto=format&fit=crop',
  rice: 'https://images.unsplash.com/photo-1594756202469-9ff9799b2e4e?q=80&w=2070&auto=format&fit=crop',
  chicken: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?q=80&w=2069&auto=format&fit=crop',
  beef: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=2087&auto=format&fit=crop',
  turkey: 'https://images.unsplash.com/photo-1574672280600-4accfa5b6f98?q=80&w=2069&auto=format&fit=crop',
  fish: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?q=80&w=2070&auto=format&fit=crop',
  pasta: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?q=80&w=2070&auto=format&fit=crop',
  fries: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?q=80&w=2025&auto=format&fit=crop',
  swallow: 'https://images.unsplash.com/photo-1567364815-dc78c96c84c8?q=80&w=2070&auto=format&fit=crop',
  snail: 'https://images.unsplash.com/photo-1547573854-74d2a71d0826?q=80&w=2070&auto=format&fit=crop',
  default: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1780&auto=format&fit=crop'
};

function getImageUrl(name) {
  const n = name.toLowerCase();
  if (n.includes('soup') || n.includes('pepper soup') || n.includes('afang') || n.includes('okra')) return IMGS.soup;
  if (n.includes('salad') || n.includes('coleslaw')) return IMGS.salad;
  if (n.includes('rice')) return IMGS.rice;
  if (n.includes('chicken')) return IMGS.chicken;
  if (n.includes('beef') || n.includes('stroganoff') || n.includes('gizzard')) return IMGS.beef;
  if (n.includes('turkey')) return IMGS.turkey;
  if (n.includes('fish') || n.includes('seafood')) return IMGS.fish;
  if (n.includes('pasta') || n.includes('linguine') || n.includes('mein')) return IMGS.pasta;
  if (n.includes('plantain') || n.includes('potatoes') || n.includes('fries') || n.includes('veg')) return IMGS.fries;
  if (n.includes('eba') || n.includes('semo') || n.includes('poundo') || n.includes('wheat') || n.includes('egusi') || n.includes('ogbono') || n.includes('eforiro')) return IMGS.swallow;
  if (n.includes('snail')) return IMGS.snail;
  return IMGS.default;
}

const rawMenu = {
  'Day 1 - Starters': [
    'Cream of vegetable soup',
    'Assorted meat soup'
  ],
  'Day 1 - Salads': [
    'Avocado salad',
    'Coleslaw'
  ],
  'Day 1 - Mains': [
    'Oriental Rice',
    'White basmati rice',
    'Coconut Rice',
    'Steam Veg',
    'Asian-fusion pasta',
    'Beef Stroganoff',
    'Roasted Chicken in sweet & sour',
    'Fried fish stew',
    'Spicy turkey',
    'BBQ gizzard',
    'Spicy snail',
    'Mix seafood caribbean style',
    'Fried Plantain',
    'French fries',
    'Afang',
    'Seafood okra',
    'Wheat',
    'Semo'
  ],
  'Day 2 - Starters': [
    'Cream of vegetable soup',
    'Chicken pepper soup'
  ],
  'Day 2 - Salads': [
    'Mexican beef salad',
    'Coleslaw'
  ],
  'Day 2 - Mains': [
    'Jambalaya rice',
    'White basmati rice',
    'Briyani rice',
    'Steam veg',
    'Creamy linguine pasta',
    'Vegetable butter chicken sauce',
    'Mix grill',
    'Spicy goat',
    'Roasted chicken chassis',
    'Fried fish stew',
    'BBQ turkey',
    'Sea food alaking',
    'Cajun potatoes',
    'Fried plantain',
    'Vegetable soup',
    'Egusi',
    'Poundo',
    'Eba'
  ],
  'Day 3 - Starters': [
    'Sweet corn soup',
    'Goat pepper soup'
  ],
  'Day 3 - Salads': [
    'Chicken Caesar salad',
    'Coleslaw'
  ],
  'Day 3 - Mains': [
    'Braise rice',
    'Fried rice',
    'Jollof rice',
    'Steam veg',
    'Pasta chow mein',
    'Spicy assorted meat',
    'Shredded beef in red wine sauce',
    'Chicken alaking',
    'Indonesia seafood curry',
    'Roasted turkey Manchurian gravy',
    'Spicy snail',
    'Grilled lamb in gravy sauce',
    'Ogbono',
    'Eforiro',
    'Eba',
    'Semo'
  ]
};

async function run() {
  console.log('Connecting to database...');
  await mongoose.connect(MONGODB_URI);
  console.log('Connected.');

  // Find and delete any existing "NOG VIP" event and its items to avoid duplicates on re-runs
  const oldVip = await Event.findOne({ name: 'NOG VIP' });
  if (oldVip) {
    console.log(`Found existing "NOG VIP" event (ID: ${oldVip._id}). Cleaning up old data...`);
    await MenuItem.deleteMany({ eventId: oldVip._id });
    await Event.deleteOne({ _id: oldVip._id });
    console.log('Old "NOG VIP" data cleaned.');
  }

  // Create NOG VIP as a separate event
  console.log('Creating new "NOG VIP" event...');
  const event = await Event.create({
    name: 'NOG VIP',
    date: new Date('2026-07-02T08:00:00Z'),
    isActive: true,
    requirePayment: false,
    showImages: false,
    showDescriptions: false, // toggle descriptions OFF initially
    backgroundUrl: '',
    useFrostedGlass: false
  });
  console.log(`Created separate event "NOG VIP" with ID: ${event._id}`);

  // Seed new menu items
  const itemsToInsert = [];
  for (const [category, itemNames] of Object.entries(rawMenu)) {
    for (const name of itemNames) {
      itemsToInsert.push({
        name,
        description: `Premium prepared ${name} served fresh for the NOG VIP event.`,
        price: 0,
        category,
        imageUrl: getImageUrl(name),
        eventId: event._id,
        isAvailable: true
      });
    }
  }

  const insertResult = await MenuItem.insertMany(itemsToInsert);
  console.log(`Successfully seeded ${insertResult.length} menu items for the new NOG VIP event!`);

  await mongoose.disconnect();
  console.log('Disconnected from database.');
}

run().catch(console.error);
