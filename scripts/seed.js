const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/genesis-eats';

// Define schemas locally to avoid transpilation errors in plain node environment
const EventSchema = new mongoose.Schema({
  name: { type: String, required: true },
  date: { type: Date, required: true },
  isActive: { type: Boolean, default: true }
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

// Category-level images (used as fallback where no per-item image is specified)
const IMGS = {
  breakfast: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?q=80&w=2070&auto=format&fit=crop',
  plantain: 'https://images.unsplash.com/photo-1632760414594-d1afed0ad1e7?q=80&w=2070&auto=format&fit=crop',
  eggs: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=2070&auto=format&fit=crop',
  pancakes: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?q=80&w=2070&auto=format&fit=crop',
  toast: 'https://images.unsplash.com/photo-1484723091739-30990bf20b4d?q=80&w=2047&auto=format&fit=crop',
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=2070&auto=format&fit=crop',
  coleslaw: 'https://images.unsplash.com/photo-1711048814958-7a5e8a7f2413?q=80&w=2070&auto=format&fit=crop',
  avocado: 'https://images.unsplash.com/photo-1546033169-0a5decc3e92c?q=80&w=2074&auto=format&fit=crop',
  rice: 'https://images.unsplash.com/photo-1594756202469-9ff9799b2e4e?q=80&w=2070&auto=format&fit=crop',
  jollof: 'https://images.unsplash.com/photo-1632060674540-4fc9cce15d8b?q=80&w=2070&auto=format&fit=crop',
  friedRice: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=2050&auto=format&fit=crop',
  coconutRice: 'https://images.unsplash.com/photo-1516684732162-798a0062be99?q=80&w=2070&auto=format&fit=crop',
  seafoodRice: 'https://images.unsplash.com/photo-1626776876729-bab4369a5a5a?q=80&w=2069&auto=format&fit=crop',
  soup: 'https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=2070&auto=format&fit=crop',
  egusi: 'https://images.unsplash.com/photo-1599491143421-86b424bed060?q=80&w=2070&auto=format&fit=crop',
  sauce: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?q=80&w=2080&auto=format&fit=crop',
  chicken: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c1?q=80&w=2076&auto=format&fit=crop',
  grilledChicken: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?q=80&w=2069&auto=format&fit=crop',
  turkey: 'https://images.unsplash.com/photo-1574672280600-4accfa5b6f98?q=80&w=2069&auto=format&fit=crop',
  beef: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=2087&auto=format&fit=crop',
  pasta: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?q=80&w=2070&auto=format&fit=crop',
  noodles: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?q=80&w=2064&auto=format&fit=crop',
  fries: 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?q=80&w=2025&auto=format&fit=crop',
  moimoi: 'https://images.unsplash.com/photo-1611575896629-36f2ee3bbfe8?q=80&w=2070&auto=format&fit=crop',
  yam: 'https://images.unsplash.com/photo-1586444248904-ee5cf6e25c82?q=80&w=2070&auto=format&fit=crop',
  beans: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=2092&auto=format&fit=crop',
  porridge: 'https://images.unsplash.com/photo-1559622214-f8a9850965bb?q=80&w=2070&auto=format&fit=crop',
  dessert: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=2087&auto=format&fit=crop',
  donut: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=1957&auto=format&fit=crop',
  cake: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=2089&auto=format&fit=crop',
  fruitSalad: 'https://images.unsplash.com/photo-1478369402113-1fd53f17e8b4?q=80&w=2070&auto=format&fit=crop',
  meatPie: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?q=80&w=2080&auto=format&fit=crop',
  puffPuff: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?q=80&w=2080&auto=format&fit=crop',
  cheesecake: 'https://images.unsplash.com/photo-1508737027454-e6454ef45afd?q=80&w=2074&auto=format&fit=crop',
  muffin: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?q=80&w=2065&auto=format&fit=crop',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1899&auto=format&fit=crop',
  pizza: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?q=80&w=2081&auto=format&fit=crop',
  seafoodPizza: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?q=80&w=2070&auto=format&fit=crop',
  eba: 'https://images.unsplash.com/photo-1567364815-dc78c96c84c8?q=80&w=2070&auto=format&fit=crop',
  goatMeat: 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=2069&auto=format&fit=crop',
  fish: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?q=80&w=2070&auto=format&fit=crop',
  snail: 'https://images.unsplash.com/photo-1547573854-74d2a71d0826?q=80&w=2070&auto=format&fit=crop',
  coffee: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=2070&auto=format&fit=crop',
  latte: 'https://images.unsplash.com/photo-1561047029-3000c68339ca?q=80&w=2073&auto=format&fit=crop',
  tea: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?q=80&w=2021&auto=format&fit=crop',
  water: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?q=80&w=2076&auto=format&fit=crop',
  softDrink: 'https://images.unsplash.com/photo-1581636625402-29b2a704ef13?q=80&w=1887&auto=format&fit=crop',
  beer: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?q=80&w=2070&auto=format&fit=crop',
  juice: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?q=80&w=1887&auto=format&fit=crop',
  yogurt: 'https://images.unsplash.com/photo-1488477304112-4944851de03d?q=80&w=2069&auto=format&fit=crop',
  sausage: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?q=80&w=2070&auto=format&fit=crop',
  cowleg: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?q=80&w=2070&auto=format&fit=crop',
};

const seedItems = [
  // ──────────────── BREAKFAST ────────────────
  { name: 'Fried Plantain', description: 'Golden-fried sweet plantain slices, perfectly caramelised and served hot.', price: 600, category: 'Breakfast', imageUrl: IMGS.plantain },
  { name: 'Grilled Potatoes', description: 'Seasoned potatoes grilled to a smoky finish with herbs and spices.', price: 2500, category: 'Breakfast', imageUrl: IMGS.fries },
  { name: 'French Fries', description: 'Crispy golden fries seasoned with sea salt, served fresh and hot.', price: 2200, category: 'Breakfast', imageUrl: IMGS.fries },
  { name: 'Boiled Eggs', description: 'Fresh farm eggs, perfectly boiled to your liking.', price: 500, category: 'Breakfast', imageUrl: IMGS.eggs },
  { name: 'Egg Sauce', description: 'Savoury egg sauce cooked with tomatoes, peppers and onions.', price: 2000, category: 'Breakfast', imageUrl: IMGS.sauce },
  { name: 'Fish Sauce', description: 'Rich and flavourful fish sauce made with fresh tilapia, tomatoes and spices.', price: 2500, category: 'Breakfast', imageUrl: IMGS.sauce },
  { name: 'Vegetable Sauce', description: 'Light, nutritious vegetable sauce stir-fried with mixed seasonal vegetables.', price: 1500, category: 'Breakfast', imageUrl: IMGS.sauce },
  { name: 'Fruit Salad (Cup)', description: 'Fresh seasonal fruits served chilled in a cup — a refreshing breakfast treat.', price: 800, category: 'Breakfast', imageUrl: IMGS.fruitSalad },
  { name: 'Pancakes', description: 'Fluffy homemade pancakes served with your choice of maple syrup, chocolate or pancake syrup.', price: 1800, category: 'Breakfast', imageUrl: IMGS.pancakes },
  { name: 'Scrambled Eggs', description: 'Soft, creamy scrambled eggs made with fresh farm eggs and butter.', price: 1200, category: 'Breakfast', imageUrl: IMGS.eggs },
  { name: 'Sausages', description: 'Grilled pork sausages, perfectly seasoned and served hot.', price: 1200, category: 'Breakfast', imageUrl: IMGS.sausage },
  { name: 'Turkey Bacon', description: 'Crispy smoked turkey bacon, a leaner and delicious breakfast choice.', price: 3500, category: 'Breakfast', imageUrl: IMGS.turkey },
  { name: 'Boiled Yam', description: 'Soft, freshly boiled Nigerian yam — a hearty breakfast staple.', price: 1500, category: 'Breakfast', imageUrl: IMGS.yam },
  { name: 'Chicken Club Sandwich', description: 'Layered triple-decker sandwich with grilled chicken, lettuce, tomato and mayo.', price: 2000, category: 'Breakfast', imageUrl: IMGS.burger },
  { name: 'Vegetarian Sandwich', description: 'Fresh sandwich filled with seasonal roasted vegetables and creamy avocado spread.', price: 2000, category: 'Breakfast', imageUrl: IMGS.toast },
  { name: 'Toast', description: 'Thick-sliced bread toasted to golden perfection, served with butter and jam.', price: 1000, category: 'Breakfast', imageUrl: IMGS.toast },
  { name: 'Bread Rolls & Butter', description: 'Freshly baked soft bread rolls served warm with creamy butter.', price: 1000, category: 'Breakfast', imageUrl: IMGS.toast },
  { name: 'Baked Beans', description: 'Classic baked beans in a rich tomato sauce — a hearty breakfast companion.', price: 1000, category: 'Breakfast', imageUrl: IMGS.beans },
  { name: 'Breakfast Pizza', description: 'Freshly baked pizza topped with scrambled eggs, sausage, cheese and bacon.', price: 12000, category: 'Breakfast', imageUrl: IMGS.pizza },

  // ──────────────── SALADS ────────────────
  { name: 'Coleslaw', description: 'Creamy homemade coleslaw with fresh shredded cabbage and carrots.', price: 1000, category: 'Salads', imageUrl: IMGS.coleslaw },
  { name: 'Rich Salad', description: 'A generous salad with mixed greens, eggs, vegetables and your choice of dressing.', price: 6000, category: 'Salads', imageUrl: IMGS.salad },
  { name: 'Chicken Salad', description: 'Tender grilled chicken breast on a bed of fresh greens with choice of dressing.', price: 6000, category: 'Salads', imageUrl: IMGS.salad },
  { name: 'Avocado Salad', description: 'Creamy ripe avocado with cherry tomatoes, cucumber and a light vinaigrette.', price: 6000, category: 'Salads', imageUrl: IMGS.avocado },
  { name: 'Vegetable Salad', description: 'Crisp seasonal vegetables tossed with your choice of house dressing.', price: 2500, category: 'Salads', imageUrl: IMGS.salad },

  // ──────────────── RICE ────────────────
  { name: 'Asun Fried Rice', description: 'Special fried rice cooked with smoky spiced asun goat meat.', price: 7000, category: 'Rice', imageUrl: IMGS.friedRice },
  { name: 'Jollof Rice', description: 'Classic West African party jollof, slow-cooked in a rich tomato base with spices.', price: 3500, category: 'Rice', imageUrl: IMGS.jollof },
  { name: 'Coconut Rice', description: 'Fragrant long-grain rice slow-cooked in creamy coconut milk with bay leaf.', price: 3000, category: 'Rice', imageUrl: IMGS.coconutRice },
  { name: 'Fried Rice', description: 'Classic Nigerian fried rice loaded with mixed vegetables and seasoning.', price: 3000, category: 'Rice', imageUrl: IMGS.friedRice },
  { name: 'Native Rice', description: 'Traditional palm oil rice cooked with crayfish, iru and assorted ingredients.', price: 3500, category: 'Rice', imageUrl: IMGS.jollof },
  { name: 'Special Fried Rice', description: 'Elevated fried rice with premium ingredients, shrimps and seasonal vegetables.', price: 4000, category: 'Rice', imageUrl: IMGS.friedRice },
  { name: 'Seafood Rice', description: 'Flavour-rich rice cooked with fresh prawns, squid and a medley of seafood.', price: 8500, category: 'Rice', imageUrl: IMGS.seafoodRice },
  { name: 'Vegetable Rice & Chunks', description: 'Healthy vegetable rice served with soy protein chunks in a savoury sauce.', price: 6000, category: 'Rice', imageUrl: IMGS.rice },
  { name: 'Snow White Rice', description: 'Plain steamed long-grain white rice, the perfect side for any sauce or stew.', price: 2500, category: 'Rice', imageUrl: IMGS.rice },
  { name: 'Moroccan Rice', description: 'Aromatic spiced rice with nuts, dried fruits and warm North African spices.', price: 12000, category: 'Rice', imageUrl: IMGS.rice },

  // ──────────────── SAUCES ────────────────
  { name: 'Egg Sauce (Sauce)', description: 'Savoury egg sauce with tomatoes, peppers and onions — pairs perfectly with yam or rice.', price: 2500, category: 'Sauces', imageUrl: IMGS.sauce },
  { name: 'Fish Sauce (Sauce)', description: 'Rich tilapia-based sauce seasoned with traditional Nigerian spices and peppers.', price: 2500, category: 'Sauces', imageUrl: IMGS.sauce },
  { name: 'Vegetable Sauce (Sauce)', description: 'Healthy mixed vegetable stir-fry sauce, lightly seasoned and full of colour.', price: 3000, category: 'Sauces', imageUrl: IMGS.sauce },
  { name: 'Chicken Sauce', description: 'Tender shredded chicken in a savoury tomato-based sauce with aromatic spices.', price: 3500, category: 'Sauces', imageUrl: IMGS.chicken },
  { name: 'Shredded Beef Sauce', description: 'Slow-cooked shredded beef in a rich peppered tomato sauce.', price: 3500, category: 'Sauces', imageUrl: IMGS.beef },
  { name: 'Steam Veg — National', description: 'Lightly steamed Nigerian vegetables served with butter and seasoning.', price: 2000, category: 'Sauces', imageUrl: IMGS.sauce },
  { name: 'Steam Veg — Continental', description: 'Blanched continental vegetables with a light garlic butter glaze.', price: 2000, category: 'Sauces', imageUrl: IMGS.sauce },

  // ──────────────── NATIONAL SOUPS ────────────────
  { name: 'Egusi Soup', description: 'Creamy ground melon seed soup cooked with assorted meats and smoked fish.', price: 3000, category: 'National Soups', imageUrl: IMGS.egusi },
  { name: 'Seafood Okra', description: 'Thick okra soup loaded with fresh prawns, periwinkle, crab and fish.', price: 8000, category: 'National Soups', imageUrl: IMGS.soup },
  { name: 'Edikang-ong / Afang', description: 'Rich Cross-River leaf soup made with water leaves, afang leaves and assorted meats.', price: 4000, category: 'National Soups', imageUrl: IMGS.soup },
  { name: 'Oha Soup', description: 'Traditional Igbo delicacy made with oha leaves, cocoyam and assorted meats.', price: 4000, category: 'National Soups', imageUrl: IMGS.soup },
  { name: 'Fisherman Soup', description: 'Bold pepper-forward seafood soup with catfish, prawns and a smoky base.', price: 8500, category: 'National Soups', imageUrl: IMGS.soup },
  { name: 'Ofe Nsala', description: 'Light, peppery white soup with tender chicken or catfish and yam as a thickener.', price: 4500, category: 'National Soups', imageUrl: IMGS.soup },
  { name: 'Bitter Leaf Soup', description: 'Traditional bitter leaf soup with assorted meat, crayfish and ede cocoyam.', price: 3500, category: 'National Soups', imageUrl: IMGS.soup },

  // ──────────────── PROTEIN ────────────────
  { name: 'Pepper Chicken', description: 'Succulent chicken pieces coated in a fiery peppered sauce, full of bold flavour.', price: 4500, category: 'Protein', imageUrl: IMGS.chicken },
  { name: 'Grilled Chicken', description: 'Whole chicken quarters marinated in house spice blend and flame-grilled to perfection.', price: 4500, category: 'Protein', imageUrl: IMGS.grilledChicken },
  { name: 'Mini Chicken', description: 'Bite-sized seasoned chicken pieces, perfectly fried and great as a side.', price: 3000, category: 'Protein', imageUrl: IMGS.chicken },
  { name: 'Chicken Pepper Soup', description: 'Aromatic, light broth with tender chicken pieces infused with African spices.', price: 2000, category: 'Protein', imageUrl: IMGS.soup },
  { name: 'Fried Beef', description: 'Tender beef chunks fried to a golden finish with onions and seasoning.', price: 2000, category: 'Protein', imageUrl: IMGS.beef },
  { name: 'Assorted Stew', description: 'Rich tomato stew cooked with assorted meats — beef, offal and smoked fish.', price: 4000, category: 'Protein', imageUrl: IMGS.beef },
  { name: 'Grilled Turkey', description: 'Whole turkey quarters marinated and slow-grilled over charcoal to perfection.', price: 7500, category: 'Protein', imageUrl: IMGS.turkey },
  { name: 'Pepper Turkey', description: 'Bold and spicy peppered turkey — a crowd favourite at every event.', price: 6500, category: 'Protein', imageUrl: IMGS.turkey },
  { name: 'Mini Turkey', description: 'Smaller turkey portions, perfectly seasoned and fried golden.', price: 4500, category: 'Protein', imageUrl: IMGS.turkey },

  // ──────────────── PASTA ────────────────
  { name: 'Spaghetti Jollof', description: 'Nigerian-style jollof spaghetti cooked with tomatoes, peppers and mixed vegetables.', price: 4000, category: 'Pasta', imageUrl: IMGS.pasta },
  { name: 'Native Spaghetti', description: 'Spaghetti cooked in a palm oil base with crayfish and traditional Nigerian spices.', price: 4000, category: 'Pasta', imageUrl: IMGS.pasta },
  { name: 'Baked Pasta', description: 'Oven-baked pasta layered with béchamel sauce, minced meat and melted cheese.', price: 4000, category: 'Pasta', imageUrl: IMGS.pasta },
  { name: 'Stir Fry Spaghetti', description: 'Wok-tossed spaghetti with colourful vegetables and a savoury stir-fry sauce.', price: 4000, category: 'Pasta', imageUrl: IMGS.pasta },
  { name: 'Singapore Noodles', description: 'Thin rice noodles stir-fried with egg, vegetables and a light curry seasoning.', price: 4000, category: 'Pasta', imageUrl: IMGS.noodles },

  // ──────────────── SIDES ────────────────
  { name: 'Fried Plantain (Side)', description: 'Sweet ripe plantain slices, deep-fried to golden caramelised perfection.', price: 600, category: 'Sides', imageUrl: IMGS.plantain },
  { name: 'Grilled Potatoes (Side)', description: 'Herb-seasoned potatoes grilled until tender and slightly charred.', price: 2500, category: 'Sides', imageUrl: IMGS.fries },
  { name: 'French Fries (Side)', description: 'Classic crispy golden fries, salted and served fresh.', price: 1000, category: 'Sides', imageUrl: IMGS.fries },
  { name: 'Moi Moi', description: 'Steamed black-eyed pea pudding made with peppers, onions and a choice of filling.', price: 1000, category: 'Sides', imageUrl: IMGS.moimoi },
  { name: 'Boiled Eggs (Side)', description: 'Fresh farm eggs boiled to your liking — soft or hard.', price: 500, category: 'Sides', imageUrl: IMGS.eggs },
  { name: 'Boiled Irish Potatoes', description: 'Tender boiled Irish potatoes, a great accompaniment to any sauce.', price: 1500, category: 'Sides', imageUrl: IMGS.fries },
  { name: 'Boiled Sweet Potatoes', description: 'Naturally sweet and nutritious boiled sweet potatoes.', price: 1000, category: 'Sides', imageUrl: IMGS.yam },
  { name: 'Ugba Sauce & Roasted Plantain', description: 'Traditional oil-bean (ugba) sauce served with smoky roasted plantain.', price: 5000, category: 'Sides', imageUrl: IMGS.plantain },
  { name: 'Ukwa', description: 'Traditional Nigerian breadfruit porridge cooked with palm oil, crayfish and spices.', price: 7000, category: 'Sides', imageUrl: IMGS.beans },

  // ──────────────── PORRIDGE ────────────────
  { name: 'Beans Porridge', description: 'Hearty black-eyed pea porridge cooked in palm oil with smoked fish and crayfish.', price: 2000, category: 'Porridge', imageUrl: IMGS.beans },
  { name: 'Yam Porridge', description: 'Soft yam pieces cooked down in a rich palm-oil pepper stew.', price: 2000, category: 'Porridge', imageUrl: IMGS.porridge },
  { name: 'Unripe Plantain Porridge', description: 'Nutritious unripe plantain porridge cooked with leaf vegetables and fish.', price: 2500, category: 'Porridge', imageUrl: IMGS.porridge },

  // ──────────────── DESSERTS ────────────────
  { name: 'Fruit Salad', description: 'A generous bowl of freshly cut seasonal fruits — light, fresh and delicious.', price: 3000, category: 'Desserts', imageUrl: IMGS.fruitSalad },
  { name: 'Donuts', description: 'Light and airy glazed donuts, freshly made and dusted with sugar.', price: 800, category: 'Desserts', imageUrl: IMGS.donut },
  { name: 'Cake', description: 'Moist slice of homemade layer cake with creamy frosting.', price: 1000, category: 'Desserts', imageUrl: IMGS.cake },
  { name: 'Cookies', description: 'Freshly baked assorted cookies — crispy on the edge, chewy in the centre.', price: 2500, category: 'Desserts', imageUrl: IMGS.cake },

  // ──────────────── PASTRIES ────────────────
  { name: 'Meat Pie', description: 'Flaky shortcrust pastry filled with seasoned minced beef and vegetables.', price: 1500, category: 'Pastries', imageUrl: IMGS.meatPie },
  { name: 'Chicken Pie', description: 'Golden pastry filled with spiced shredded chicken and diced vegetables.', price: 1500, category: 'Pastries', imageUrl: IMGS.meatPie },
  { name: 'Sausage Roll', description: 'Puff pastry wrapped around a seasoned sausage filling, baked golden.', price: 1000, category: 'Pastries', imageUrl: IMGS.meatPie },
  { name: 'Puff Puff', description: 'Nigerian deep-fried dough balls — fluffy, lightly spiced and utterly addictive.', price: 800, category: 'Pastries', imageUrl: IMGS.puffPuff },
  { name: 'Cheese Cake', description: 'Creamy New York-style cheesecake on a buttery biscuit base.', price: 3500, category: 'Pastries', imageUrl: IMGS.cheesecake },
  { name: 'Fruit Tart', description: 'Crisp pastry shell filled with custard cream and topped with fresh glazed fruit.', price: 2500, category: 'Pastries', imageUrl: IMGS.fruitSalad },
  { name: 'Parfait', description: 'Layered dessert with granola, yoghurt and fresh fruit — served chilled.', price: 5000, category: 'Pastries', imageUrl: IMGS.yogurt },
  { name: 'Muffins', description: 'Soft homemade muffins in assorted flavours — blueberry, chocolate and banana.', price: 1500, category: 'Pastries', imageUrl: IMGS.muffin },
  { name: 'Jam Donut', description: 'Soft pillowy donut filled with smooth strawberry jam and dusted with icing sugar.', price: 800, category: 'Pastries', imageUrl: IMGS.donut },
  { name: 'Sugar Doughnut', description: 'Classic ring doughnut rolled in fine granulated sugar while still warm.', price: 800, category: 'Pastries', imageUrl: IMGS.donut },
  { name: 'Milky Donut', description: 'Soft glazed doughnut made with whole milk for extra richness.', price: 2000, category: 'Pastries', imageUrl: IMGS.donut },
  { name: 'Chocolate Filled Donut', description: 'Fluffy donut piped with a decadent smooth chocolate filling.', price: 1000, category: 'Pastries', imageUrl: IMGS.donut },
  { name: 'Burger', description: 'Juicy beef patty in a toasted brioche bun with lettuce, tomato and sauce.', price: 5000, category: 'Pastries', imageUrl: IMGS.burger },
  { name: 'Chicken Mayo', description: 'Grilled chicken fillet layered with creamy mayo in a soft roll.', price: 2000, category: 'Pastries', imageUrl: IMGS.burger },

  // ──────────────── PIZZA ────────────────
  { name: 'Vegetable Pizza (Medium)', description: 'Wood-fired pizza topped with seasonal roasted vegetables and mozzarella.', price: 6000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Vegetable Pizza (Large)', description: 'Large wood-fired pizza topped with seasonal roasted vegetables and mozzarella.', price: 9000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Vegetable Pizza (Odogwu)', description: 'Extra-large sharing vegetable pizza — the king-size option.', price: 15000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Chicken Pizza (Medium)', description: 'Tender grilled chicken, peppers and onions on a classic tomato sauce base.', price: 6000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Chicken Pizza (Large)', description: 'Large version of our popular chicken pizza with extra toppings.', price: 9000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Chicken Pizza (Odogwu)', description: 'Massive sharing chicken pizza loaded with toppings.', price: 15000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Beef Pizza (Medium)', description: 'Seasoned minced beef and caramelised onions on a rich tomato base.', price: 6000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Beef Pizza (Large)', description: 'Large beef pizza with extra seasoned mince and peppers.', price: 9000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Beef Pizza (Odogwu)', description: 'Sharing-size beef pizza, perfect for the whole table.', price: 15000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Sausage Pizza (Medium)', description: 'Sliced premium sausage links on a smoky BBQ-infused pizza base.', price: 8000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Sausage Pizza (Large)', description: 'Large sausage pizza with extra meat and melted cheese.', price: 12000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Sausage Pizza (Odogwu)', description: 'King-size sausage pizza loaded generously across every slice.', price: 18000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Pepperoni Pizza (Medium)', description: 'Classic pepperoni pizza with crispy curled edges and extra mozzarella.', price: 8000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Pepperoni Pizza (Large)', description: 'Large pepperoni pizza — generously topped and perfectly baked.', price: 12000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Pepperoni Pizza (Odogwu)', description: 'Sharing-size pepperoni pizza, double the slices double the flavour.', price: 18000, category: 'Pizza', imageUrl: IMGS.pizza },
  { name: 'Seafood Pizza (Medium)', description: 'Fresh prawns, calamari and smoked salmon on a cream sauce base.', price: 8000, category: 'Pizza', imageUrl: IMGS.seafoodPizza },
  { name: 'Seafood Pizza (Large)', description: 'Large seafood pizza loaded with mixed fresh ocean catches.', price: 12000, category: 'Pizza', imageUrl: IMGS.seafoodPizza },
  { name: 'Seafood Pizza (Odogwu)', description: 'Sharing-size seafood pizza — the premium centrepiece for any table.', price: 18000, category: 'Pizza', imageUrl: IMGS.seafoodPizza },

  // ──────────────── SWALLOW ────────────────
  { name: 'Eba', description: 'Classic Nigerian cassava flour swallow, smooth and perfectly textured.', price: 800, category: 'Swallow', imageUrl: IMGS.eba },
  { name: 'Semo', description: 'Smooth semolina swallow, light and easy to pair with any Nigerian soup.', price: 1000, category: 'Swallow', imageUrl: IMGS.eba },
  { name: 'Pounded Yam', description: 'Traditional pounded yam — smooth, stretchy and perfectly light.', price: 1000, category: 'Swallow', imageUrl: IMGS.yam },
  { name: 'Oat Meal / Wheat', description: 'Healthy oat or wheat swallow — a lighter alternative to traditional swallows.', price: 1000, category: 'Swallow', imageUrl: IMGS.eba },

  // ──────────────── SEAFOOD ────────────────
  { name: 'Cow Head in Stew', description: 'Tender slow-cooked cow head pieces simmered in a rich peppered tomato stew.', price: 4500, category: 'Seafood & Meat', imageUrl: IMGS.beef },
  { name: 'Deboned Cow Leg in Stew', description: 'Gelatinous deboned cow leg braised in a deeply flavoured tomato stew.', price: 5000, category: 'Seafood & Meat', imageUrl: IMGS.cowleg },
  { name: 'Goat Meat in Stew', description: 'Tender goat meat braised low and slow in a spiced tomato-based stew.', price: 4500, category: 'Seafood & Meat', imageUrl: IMGS.goatMeat },
  { name: 'Grilled Crocker Fish', description: 'Fresh whole crocker fish marinated in spices and grilled over open flame.', price: 6000, category: 'Seafood & Meat', imageUrl: IMGS.fish },
  { name: 'Fried Titus', description: 'Seasoned Titus mackerel, fried to golden crispiness.', price: 3500, category: 'Seafood & Meat', imageUrl: IMGS.fish },
  { name: 'Dry Catfish in Stew', description: 'Smoky dry catfish stewed down in a rich tomato-and-pepper base.', price: 5000, category: 'Seafood & Meat', imageUrl: IMGS.fish },
  { name: 'Jumbo Snail', description: 'Large African giant snails cooked in a spiced peppery sauce.', price: 4000, category: 'Seafood & Meat', imageUrl: IMGS.snail },

  // ──────────────── COFFEE & DRINKS ────────────────
  { name: 'Espresso', description: 'Rich, concentrated shot of premium Arabica espresso.', price: 4000, category: 'Coffee & Drinks', imageUrl: IMGS.coffee },
  { name: 'Latte', description: 'Smooth espresso with steamed whole milk and a thin layer of velvety foam.', price: 4000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Flavored Latte', description: 'Your choice of latte with vanilla, caramel or hazelnut syrup.', price: 4000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Americano (M)', description: 'Double espresso diluted with hot water — bold, clean and smooth.', price: 4000, category: 'Coffee & Drinks', imageUrl: IMGS.coffee },
  { name: 'Americano (S)', description: 'Single espresso americano — a lighter coffee fix.', price: 3000, category: 'Coffee & Drinks', imageUrl: IMGS.coffee },
  { name: 'Cappuccino (M)', description: 'Medium cappuccino with equal parts espresso, steamed milk and foam.', price: 4000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Cappuccino (S)', description: 'Small cappuccino — the classic Italian coffee experience.', price: 3000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Café Mocha (M)', description: 'Espresso blended with rich chocolate sauce and steamed milk.', price: 4000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Café Mocha (S)', description: 'Smaller café mocha — chocolate and coffee in perfect harmony.', price: 3000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Hot Chocolate (M)', description: 'Rich and creamy hot chocolate made with premium cocoa and steamed milk.', price: 4000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Hot Chocolate (S)', description: 'Smaller portion of our indulgent homemade hot chocolate.', price: 3000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Special Latte (M)', description: 'Our signature latte with premium single-origin espresso and artisan milk art.', price: 5000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Special Latte (S)', description: 'Smaller version of our signature premium latte.', price: 3000, category: 'Coffee & Drinks', imageUrl: IMGS.latte },
  { name: 'Black Coffee', description: 'Strong, pure black coffee — no milk, no sugar, just great beans.', price: 4000, category: 'Coffee & Drinks', imageUrl: IMGS.coffee },
  { name: 'Tea', description: 'Premium loose-leaf tea served with milk and sugar on the side.', price: 2000, category: 'Coffee & Drinks', imageUrl: IMGS.tea },
  { name: 'Water', description: 'Chilled still mineral water, served cold.', price: 500, category: 'Coffee & Drinks', imageUrl: IMGS.water },
  { name: 'Soft Drink', description: 'Your choice of chilled carbonated soft drink.', price: 1000, category: 'Coffee & Drinks', imageUrl: IMGS.softDrink },
  { name: 'Yogurt', description: 'Smooth and creamy premium yogurt, served chilled.', price: 5000, category: 'Coffee & Drinks', imageUrl: IMGS.yogurt },
  { name: 'Energy Drink', description: 'Chilled energy drink to keep you going through the day.', price: 2000, category: 'Coffee & Drinks', imageUrl: IMGS.softDrink },
  { name: 'Fresh Juice', description: 'Freshly squeezed fruit juice — ask your server for today\'s flavour.', price: 2500, category: 'Coffee & Drinks', imageUrl: IMGS.juice },
  { name: 'Juice', description: 'Chilled premium bottled or carton juice in assorted flavours.', price: 2500, category: 'Coffee & Drinks', imageUrl: IMGS.juice },
  { name: 'Heineken', description: 'Ice-cold Heineken lager beer, perfectly chilled.', price: 1500, category: 'Coffee & Drinks', imageUrl: IMGS.beer },
  { name: 'Guinness', description: 'The iconic dark stout — rich, creamy and full of character.', price: 1500, category: 'Coffee & Drinks', imageUrl: IMGS.beer },
];

async function seed() {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected. Wiping existing events and menu items...');

    await Event.deleteMany({});
    await MenuItem.deleteMany({});

    console.log('Creating NOG event...');
    const event = await Event.create({
      name: 'NOG',
      date: new Date('2026-07-01T08:00:00Z'),
      isActive: true,
      tagline: 'Genesis Group — Official Caterer to NOG',
      note: 'Meals may differ from day to day.',
    });

    console.log(`Event created: NOG (ID: ${event._id})`);
    console.log(`Seeding ${seedItems.length} menu items...`);

    const itemsWithEventId = seedItems.map((item) => ({
      ...item,
      eventId: event._id
    }));

    await MenuItem.insertMany(itemsWithEventId);

    console.log(`✅ Done! ${seedItems.length} items seeded for NOG.`);
  } catch (err) {
    console.error('Seeding failed:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from database.');
  }
}

seed();
