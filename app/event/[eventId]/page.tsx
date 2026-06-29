'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

interface IMenuItem {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
}

interface IActiveCart {
  joinCode: string;
  tableLocation: string;
  name: string;
  sessionId: string;
  eventId?: string;
}

export default function MenuSelection() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [menuItems, setMenuItems] = useState<IMenuItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [eventName, setEventName] = useState('Event Menu');
  const [eventTagline, setEventTagline] = useState('');
  const [eventNote, setEventNote] = useState('');
  const [showImages, setShowImages] = useState(true);
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [requirePayment, setRequirePayment] = useState(true);
  const [backgroundUrl, setBackgroundUrl] = useState('');
  const [useFrostedGlass, setUseFrostedGlass] = useState(false);
  const [activeCart, setActiveCart] = useState<IActiveCart | null>(null);
  const [addingItemId, setAddingItemId] = useState<string | null>(null);
  const [addedMessage, setAddedMessage] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Load cart from localStorage and validate it is still active on the server
  useEffect(() => {
    const saved = localStorage.getItem('genesis_active_cart');
    if (!saved) return;

    let parsed: IActiveCart | null = null;
    try {
      parsed = JSON.parse(saved);
    } catch (e) {
      localStorage.removeItem('genesis_active_cart');
      return;
    }

    if (!parsed) return;

    fetch(`/api/cart/${parsed.joinCode}`)
      .then((r) => r.json())
      .then((data) => {
        const status = data?.cart?.status;
        if (!status || status !== 'open') {
          localStorage.removeItem('genesis_active_cart');
        } else {
          setActiveCart(parsed);
        }
      })
      .catch(() => {
        setActiveCart(parsed);
      });
  }, []);

  // Fetch menu and event info
  useEffect(() => {
    async function fetchData() {
      try {
        const eventsRes = await fetch('/api/events');
        const eventsData = await eventsRes.json();
        if (Array.isArray(eventsData)) {
          const currentEvent = eventsData.find((e: any) => e._id === eventId);
          if (currentEvent) {
            setEventName(currentEvent.name);
            setEventTagline(currentEvent.tagline || '');
            setEventNote(currentEvent.note || '');
            setShowImages(currentEvent.showImages !== false);
            setShowDescriptions(currentEvent.showDescriptions !== false);
            setRequirePayment(currentEvent.requirePayment !== false);
            setBackgroundUrl(currentEvent.backgroundUrl || '');
            setUseFrostedGlass(currentEvent.useFrostedGlass === true);
          }
        }

        const menuRes = await fetch(`/api/events/${eventId}/menu`);
        const menuData = await menuRes.json();
        if (Array.isArray(menuData)) {
          setMenuItems(menuData);

          const cats: string[] = [];
          menuData.forEach((item) => {
            if (item.category && !cats.includes(item.category)) {
              cats.push(item.category);
            }
          });
          cats.sort((a, b) => a.localeCompare(b));
          setCategories(cats);
          if (cats.length > 0) setSelectedCategory(cats[0]);
        }
      } catch (err) {
        console.error('Failed to load menu data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [eventId]);

  const handleAddToCart = async (item: IMenuItem) => {
    if (!activeCart) {
      router.push(`/event/${eventId}/cart/create`);
      return;
    }

    setAddingItemId(item._id);
    try {
      const res = await fetch(`/api/cart/${activeCart.joinCode}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menuItemId: item._id,
          quantity: 1,
          sessionId: activeCart.sessionId,
          memberName: activeCart.name,
          action: 'add',
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setAddedMessage(`Added ${item.name} to Cart`);
        setTimeout(() => setAddedMessage(null), 3000);
      } else {
        const errMsg: string = data.error || '';
        if (
          errMsg.includes('not active') ||
          errMsg.includes('not open') ||
          errMsg.includes('expired') ||
          errMsg.includes('paid') ||
          errMsg.includes('delivered')
        ) {
          localStorage.removeItem('genesis_active_cart');
          setActiveCart(null);
          setAddedMessage('Your previous cart is no longer active. Please create or join a new cart.');
          setTimeout(() => setAddedMessage(null), 5000);
        } else {
          alert(errMsg || 'Failed to add item');
        }
      }
    } catch (err) {
      console.error(err);
      alert('Error adding item to cart');
    } finally {
      setAddingItemId(null);
    }
  };

  // Items filtered by both category and search query
  const filteredItems = menuItems.filter((item) => {
    const matchesCategory = !search && item.category === selectedCategory;
    const matchesSearch =
      search.trim().length > 0 &&
      (item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase()));
    return matchesCategory || matchesSearch;
  });

  return (
    <div className="flex flex-col min-h-screen">
      {/* Full-Screen Background Image Overlay */}
      {backgroundUrl && (
        <>
          <div
            className={`fixed inset-0 -z-10 transition-all duration-500 ${
              useFrostedGlass ? 'blur-[12px] scale-105' : ''
            }`}
            style={{
              backgroundImage: `url(${backgroundUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundAttachment: 'fixed',
            }}
          />
          <div className="fixed inset-0 -z-10 bg-black/10 backdrop-blur-[2px]" />
        </>
      )}
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-50 flex justify-between items-center px-container-margin h-20 bg-primary shadow-sm text-on-primary">
        <div className="flex items-center gap-3">
          <Link href="/" className="active:scale-95 duration-100 flex items-center">
            <span className="material-symbols-outlined text-[28px] mr-2">arrow_back</span>
          </Link>
          <img src="/genesis-logo1.png" alt="Genesis Logo" className="h-9 w-auto object-contain" />
        </div>
        <div className="flex items-center gap-4">
          <a
            href="https://genesisrestaurant.com.ng/restaurants"
            target="_blank"
            rel="noopener noreferrer"
            className="border border-on-primary/30 hover:bg-on-primary/10 text-on-primary font-sans text-label-sm font-bold px-3 py-1.5 rounded-lg active:scale-95 duration-100 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[15px]">location_on</span>
            <span className="hidden sm:inline">See Our Locations</span>
            <span className="sm:hidden">Locations</span>
          </a>
          {requirePayment && (
            activeCart ? (
              <Link
                href={`/cart/${activeCart.joinCode}`}
                className="bg-secondary-fixed text-on-secondary-fixed font-sans text-label-sm font-bold px-4 py-2 rounded-lg flex items-center gap-2 active:scale-95 duration-100 shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px]">shopping_cart</span>
                <span>Cart: {activeCart.joinCode}</span>
              </Link>
            ) : (
              <div className="flex gap-2">
                <Link
                  href={`/event/${eventId}/cart/create`}
                  className="bg-secondary-fixed text-on-secondary-fixed font-sans text-label-sm font-bold px-3 py-1.5 rounded-lg active:scale-95 duration-100"
                >
                  Create Cart
                </Link>
                <Link
                  href={`/event/${eventId}/cart/join`}
                  className="border border-on-primary/30 hover:bg-on-primary/10 text-on-primary font-sans text-label-sm font-bold px-3 py-1.5 rounded-lg active:scale-95 duration-100"
                >
                  Join Cart
                </Link>
              </div>
            )
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-32 px-container-margin max-w-5xl mx-auto flex-grow w-full">
        {/* Event Header Banner */}
        <div className={`p-md rounded-xl ambient-shadow mb-lg border transition-all duration-300 ${
          useFrostedGlass 
            ? 'bg-surface-container-lowest/30 backdrop-blur-md border-white/20 text-on-surface' 
            : 'bg-surface-container-low border-surface-variant/30'
        }`}>
          <div className="flex justify-between items-start flex-wrap gap-4">
            <div>
              <h2 className="font-sans text-headline-md text-primary font-bold">{eventName}</h2>
              {eventTagline && (
                <p className="font-sans text-label-sm text-secondary font-bold tracking-wide mt-0.5">
                  {eventTagline}
                </p>
              )}
              {eventNote && (
                <div className="flex items-center gap-1 mt-sm">
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant">info</span>
                  <p className="font-sans text-body-sm text-on-surface-variant italic">{eventNote}</p>
                </div>
              )}
            </div>
            {activeCart && (
              <div className="bg-surface-container-lowest px-md py-sm rounded-lg border border-surface-variant/50 text-right shrink-0">
                <p className="text-xs text-on-surface-variant uppercase font-bold tracking-wider">Active Table</p>
                <p className="font-sans text-label-md font-extrabold text-secondary">{activeCart.tableLocation}</p>
              </div>
            )}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-md">
          <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px]">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search the menu..."
            className={`w-full border-none rounded-xl pl-12 pr-md py-md font-sans text-body-md text-on-surface placeholder:text-on-surface-variant/50 outline-none focus:ring-2 focus:ring-secondary/40 transition-all ${
              useFrostedGlass ? 'bg-surface-container-lowest/40 backdrop-blur-md' : 'bg-surface-container-low'
            }`}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-md top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          )}
        </div>

        {/* Category Navigation — hidden when searching */}
        {!search && categories.length > 0 && (
          <nav className={`flex items-center gap-2 overflow-x-auto hide-scrollbar px-sm py-2 mb-lg sticky top-20 z-40 border rounded-xl transition-all duration-300 ${
            useFrostedGlass 
              ? 'bg-surface/20 backdrop-blur-lg border-white/10' 
              : 'bg-surface border-surface-variant/20'
          }`}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex-shrink-0 font-bold px-4 py-1.5 rounded-lg transition-all duration-200 ${
                  selectedCategory === cat
                    ? 'bg-secondary text-on-secondary shadow-sm'
                    : 'text-on-surface-variant/80 hover:text-secondary hover:bg-surface-container-low/40'
                }`}
              >
                <span className="font-sans text-label-md">{cat}</span>
              </button>
            ))}
          </nav>
        )}

        {/* View mode toggle and results count bar */}
        {!loading && filteredItems.length > 0 && (
          <div className="flex justify-between items-center mb-md font-sans">
            <div>
              {search ? (
                <p className="text-label-sm text-on-surface-variant">
                  {filteredItems.length} result{filteredItems.length !== 1 ? 's' : ''} for &ldquo;{search}&rdquo;
                </p>
              ) : (
                <h3 className="text-headline-xs text-primary font-bold">{selectedCategory}</h3>
              )}
            </div>
            <div className={`flex items-center p-1 rounded-lg border border-surface-variant/20 transition-all duration-300 ${
              useFrostedGlass ? 'bg-surface-container-lowest/30 backdrop-blur-md' : 'bg-surface-container-low'
            }`}>
              <button
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold transition-all duration-200 ${
                  viewMode === 'grid'
                    ? 'bg-secondary text-on-secondary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
                title="Grid View"
              >
                <span className="material-symbols-outlined text-[16px]">grid_view</span>
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold transition-all duration-200 ${
                  viewMode === 'list'
                    ? 'bg-secondary text-on-secondary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
                title="List View"
              >
                <span className="material-symbols-outlined text-[16px]">format_list_bulleted</span>
                <span className="hidden sm:inline">List</span>
              </button>
            </div>
          </div>
        )}

        {/* Added to Cart Notification Toast */}
        {addedMessage && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-secondary text-on-secondary px-lg py-md rounded-full shadow-lg flex items-center gap-2 success-checkmark-animation whitespace-nowrap">
            <span className="material-symbols-outlined text-[20px]">check_circle</span>
            <span className="font-sans text-label-md font-bold">{addedMessage}</span>
          </div>
        )}

        {loading ? (
          <div className="py-xl text-center">
            <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-md text-on-surface-variant font-medium">Loading menu...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-surface-container-lowest p-xl rounded-xl ambient-shadow text-center border border-surface-variant/30">
            <span className="material-symbols-outlined text-[64px] text-primary mb-md">
              restaurant_menu
            </span>
            <h4 className="text-headline-sm font-bold mb-xs">No Items Found</h4>
            <p className="text-on-surface-variant max-w-md mx-auto">
              {search
                ? `No menu items match "${search}". Try a different search term.`
                : `There are no items listed in the ${selectedCategory} category yet.`}
            </p>
          </div>
        ) : viewMode === 'list' ? (
          <div className={`p-md rounded-xl border transition-all duration-300 flex flex-col gap-sm ${
            useFrostedGlass 
              ? 'bg-surface-container-lowest/30 backdrop-blur-md border-white/20' 
              : 'bg-surface-container-low border-surface-variant/30'
          }`}>
            {filteredItems.map((item) => (
              <div
                key={item._id}
                className="flex items-center justify-between py-md border-b last:border-b-0 border-surface-variant/20 gap-sm group font-sans"
              >
                <div className="flex-grow flex items-center min-w-0 pr-md">
                  <span className="text-body-lg text-on-surface font-extrabold truncate">
                    {item.name}
                  </span>
                  {item.price > 0 && (
                    <span className="border-b border-dashed border-on-surface-variant/20 flex-grow mx-4 self-end mb-1.5 opacity-50"></span>
                  )}
                </div>
                <div className="flex items-center gap-md shrink-0">
                  {item.price > 0 && (
                    <span className="font-bold text-primary text-body-lg">
                      ₦{item.price.toLocaleString()}
                    </span>
                  )}
                  {requirePayment && (
                    <button
                      onClick={() => handleAddToCart(item)}
                      disabled={addingItemId === item._id}
                      className="bg-secondary-fixed text-on-secondary-fixed hover:bg-secondary-container px-3 py-1.5 rounded-lg text-xs font-bold active:scale-95 duration-100 flex items-center gap-1 disabled:opacity-50 select-none shadow-sm"
                    >
                      {addingItemId === item._id ? (
                        <div className="w-4 h-4 border-2 border-on-secondary-fixed border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-[14px]">add</span>
                          <span>Add</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter">
            {filteredItems.map((item) => (
              <div
                key={item._id}
                className={`premium-card rounded-xl overflow-hidden flex flex-col group transition-all duration-300 ambient-shadow border ${
                  useFrostedGlass 
                    ? 'bg-surface-container-lowest/40 backdrop-blur-md border-white/20' 
                    : 'bg-surface-container-lowest border-surface-variant/30'
                }`}
              >
                {showImages && (
                  <div className="relative aspect-[2/1] overflow-hidden bg-surface-container-low">
                    <img
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      alt={item.name}
                      src={item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=1780&auto=format&fit=crop'}
                    />
                    {search && (
                      <span className="absolute top-2 right-2 bg-surface-container-lowest/90 text-on-surface-variant font-sans text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full">
                        {item.category}
                      </span>
                    )}
                  </div>
                )}
                <div className="p-md flex flex-col flex-grow">
                  <div className="flex justify-between items-start mb-2 gap-2">
                    <h3 className="font-sans text-headline-sm text-on-surface font-bold">
                      {item.name}
                    </h3>
                    {item.price > 0 && (
                      <span className="font-bold text-primary font-sans text-body-lg shrink-0">
                        ₦{item.price.toLocaleString()}
                      </span>
                    )}
                  </div>
                  {showDescriptions && item.description && (
                    <p className="text-on-surface-variant font-sans text-body-md mb-lg line-clamp-2">
                      {item.description}
                    </p>
                  )}
                  {requirePayment && (
                    <div className="mt-auto">
                      <button
                        onClick={() => handleAddToCart(item)}
                        disabled={addingItemId === item._id}
                        className="w-full bg-secondary-fixed text-on-secondary-fixed font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all active:scale-95 duration-100 hover:bg-secondary-container disabled:opacity-50"
                      >
                        {addingItemId === item._id ? (
                          <div className="w-5 h-5 border-2 border-on-secondary-fixed border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-[20px]">add</span>
                            <span className="font-sans text-label-md">Add to Cart</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Bottom Sticky View Cart Button for Mobile */}
      {requirePayment && activeCart && (
        <div className={`fixed bottom-0 w-full z-40 border-t p-container-margin md:hidden transition-all duration-300 ${
          useFrostedGlass 
            ? 'bg-surface/40 backdrop-blur-md border-white/10' 
            : 'bg-surface border-surface-variant/30'
        }`}>
          <Link
            href={`/cart/${activeCart.joinCode}`}
            className="w-full h-14 bg-secondary text-on-secondary font-sans text-headline-sm font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg active:scale-95 duration-100"
          >
            <span className="material-symbols-outlined">shopping_cart</span>
            <span>View Shared Cart</span>
          </Link>
        </div>
      )}
    </div>
  );
}
