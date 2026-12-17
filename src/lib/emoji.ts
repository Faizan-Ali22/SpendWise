/**
 * Suggests emoji for a category name, on the device, from a fixed word list.
 * English plus the Roman Urdu words common in Pakistan. Nothing is sent anywhere.
 * Add words to a group's list to teach it more; the first group that matches best wins.
 */
const GROUPS: [string, string[]][] = [
  // food and drink
  ['🍜', ['food', 'khana', 'meal', 'meals', 'lunch', 'dinner', 'breakfast', 'nashta', 'restaurant', 'dhaba', 'eat', 'eating', 'takeaway', 'delivery', 'foodpanda']],
  ['☕', ['coffee', 'cafe', 'chai', 'tea', 'starbucks', 'gloria', 'latte', 'espresso']],
  ['🍔', ['burger', 'fastfood', 'fast food', 'kfc', 'mcdonalds', 'pizza', 'shawarma', 'fries', 'snack', 'snacks']],
  ['🛒', ['grocery', 'groceries', 'sabzi', 'vegetables', 'fruit', 'fruits', 'kiryana', 'karyana', 'mart', 'imtiaz', 'carrefour', 'supermarket', 'rashan', 'ration', 'doodh', 'milk', 'bread', 'eggs', 'anday']],
  ['🍰', ['sweets', 'mithai', 'dessert', 'cake', 'bakery', 'icecream', 'ice cream', 'chocolate']],
  ['🥤', ['drinks', 'juice', 'soda', 'cold drink', 'water', 'pani']],
  // transport
  ['🚇', ['commute', 'metro', 'bus', 'train', 'transport', 'travel card', 'fare', 'kiraya bus']],
  ['🚕', ['taxi', 'cab', 'careem', 'uber', 'indrive', 'indriver', 'yango', 'rickshaw', 'ride', 'rides', 'bykea', 'bikeya']],
  ['⛽', ['petrol', 'fuel', 'diesel', 'gas station', 'cng', 'pump']],
  ['🚗', ['car', 'gaari', 'gari', 'vehicle', 'parking', 'toll', 'motorway', 'tuning', 'mechanic', 'service car']],
  ['🏍️', ['bike', 'motorbike', 'motorcycle', 'scooter']],
  ['✈️', ['travel', 'trip', 'flight', 'flights', 'safar', 'tour', 'holiday', 'vacation', 'hotel', 'airbnb', 'tickets', 'visa']],
  // home and bills
  ['🏠', ['rent', 'kiraya', 'house', 'ghar', 'home', 'flat', 'apartment', 'hostel', 'room']],
  ['💡', ['bills', 'bill', 'electricity', 'bijli', 'wapda', 'iesco', 'lesco', 'kelectric', 'utilities', 'utility']],
  ['🔥', ['gas', 'sui gas', 'sngpl', 'ssgc', 'lpg', 'cylinder']],
  ['🚰', ['water bill', 'pani bill', 'tanker']],
  ['🌐', ['internet', 'wifi', 'wi-fi', 'broadband', 'ptcl', 'nayatel', 'fiber', 'stormfiber']],
  ['📱', ['mobile', 'phone', 'jazz', 'zong', 'telenor', 'ufone', 'load', 'balance', 'package', 'packages', 'recharge', 'sim']],
  ['🧹', ['cleaning', 'maid', 'masi', 'safai', 'laundry', 'dhobi', 'household', 'detergent']],
  ['🛠️', ['repair', 'repairs', 'maintenance', 'plumber', 'electrician', 'carpenter', 'mistri', 'fix', 'tools']],
  ['🛋️', ['furniture', 'decor', 'sofa', 'bed', 'curtains']],
  // shopping and personal
  ['👕', ['clothes', 'kapray', 'kapre', 'clothing', 'shirt', 'shoes', 'joote', 'fashion', 'outfit', 'dress', 'tailor', 'darzi', 'khaadi', 'outfitters']],
  ['🛍️', ['shopping', 'daraz', 'amazon', 'online order', 'mall', 'purchase', 'buy']],
  ['💇', ['salon', 'barber', 'haircut', 'hair', 'nai', 'grooming', 'parlour', 'parlor', 'beauty', 'makeup']],
  ['🧴', ['toiletries', 'skincare', 'shampoo', 'soap', 'perfume', 'cosmetics', 'personal care']],
  ['🎧', ['gear', 'gadget', 'gadgets', 'headphones', 'earbuds', 'electronics', 'one-off', 'oneoff', 'accessories']],
  ['💻', ['laptop', 'computer', 'pc', 'software', 'hardware', 'freelance', 'freelancing', 'fiverr', 'upwork', 'client', 'project', 'coding', 'dev']],
  ['🎮', ['games', 'gaming', 'game', 'steam', 'playstation', 'xbox', 'pubg', 'console']],
  // health
  ['🩺', ['health', 'doctor', 'clinic', 'checkup', 'hospital', 'medical', 'consultation', 'lab', 'test', 'tests']],
  ['💊', ['medicine', 'medicines', 'dawai', 'dawa', 'pharmacy', 'chemist', 'tablets', 'vitamins']],
  ['🦷', ['dentist', 'dental', 'teeth']],
  ['👓', ['glasses', 'optician', 'lenses', 'eye', 'eyes']],
  ['🏋️', ['gym', 'fitness', 'workout', 'protein', 'supplements', 'creatine', 'sports', 'cricket', 'football', 'swimming', 'yoga']],
  // learning and work
  ['🎓', ['education', 'course', 'courses', 'university', 'uni', 'college', 'school', 'fees', 'fee', 'tuition', 'academy', 'certificate', 'certification', 'exam', 'exams', 'udemy', 'coursera']],
  ['📚', ['books', 'book', 'kitab', 'kitabain', 'stationery', 'notes', 'study', 'library']],
  ['💼', ['salary', 'tankhwah', 'tankha', 'job', 'work', 'office', 'pay', 'payroll', 'wages', 'income']],
  ['🏦', ['bank', 'savings', 'bachat', 'deposit', 'atm', 'transfer fee', 'charges', 'tax', 'taxes', 'fbr']],
  ['📈', ['investment', 'invest', 'stocks', 'shares', 'mutual fund', 'fund', 'meezan', 'returns', 'profit', 'munafa', 'dividend', 'interest']],
  ['💳', ['credit card', 'card', 'loan', 'qarz', 'karz', 'installment', 'qist', 'emi', 'debt', 'udhaar', 'udhar']],
  ['💰', ['bonus', 'cash', 'paisa', 'paise', 'money', 'refund', 'cashback', 'prize', 'reward']],
  ['🎁', ['gift', 'gifts', 'tohfa', 'tohfay', 'present', 'presents', 'birthday', 'salgirah', 'anniversary']],
  // family, faith and giving
  ['🏡', ['family', 'ghar wale', 'parents', 'ammi', 'abbu', 'abu', 'ami', 'mother', 'father', 'brother', 'bhai', 'sister', 'behen', 'kids', 'children', 'bachay', 'support']],
  ['🤲', ['charity', 'sadqa', 'sadaqah', 'sadka', 'zakat', 'zakaat', 'khairat', 'donation', 'donations', 'fitrana', 'fitra', 'help']],
  ['🕌', ['mosque', 'masjid', 'madrasa', 'umrah', 'hajj', 'religious']],
  ['🌙', ['eid', 'ramzan', 'ramadan', 'iftar', 'sehri', 'eidi']],
  ['🐐', ['qurbani', 'bakra', 'sacrifice', 'animal']],
  ['💍', ['wedding', 'shaadi', 'shadi', 'nikkah', 'nikah', 'mehndi', 'barat', 'walima', 'salami', 'jewellery', 'jewelry']],
  ['👶', ['baby', 'diapers', 'pampers', 'formula', 'nanny']],
  ['🐾', ['pet', 'pets', 'cat', 'dog', 'vet', 'pet food']],
  // fun
  ['🎬', ['movies', 'movie', 'cinema', 'netflix', 'entertainment', 'concert', 'show', 'event', 'events']],
  ['🔁', ['subscription', 'subscriptions', 'spotify', 'youtube', 'premium', 'membership', 'icloud', 'google one', 'chatgpt', 'claude', 'apps']],
  ['🎉', ['party', 'parties', 'outing', 'hangout', 'friends', 'dost', 'celebration', 'treat']],
  ['🚬', ['cigarettes', 'cigarette', 'smoking', 'vape', 'paan', 'naswar']],
  ['🧺', ['misc', 'miscellaneous', 'other', 'others', 'extra', 'random', 'kuch bhi']],
  ['⚠️', ['fine', 'fines', 'challan', 'penalty', 'late fee', 'emergency']],
]

const DEFAULTS = ['🏷️', '🛒', '🎁', '🎓', '✈️', '🏋️', '🐾', '💼']

/** Up to `max` emoji for a name, best first. Empty when nothing matches. */
export function suggestEmoji(name: string, max = 8): string[] {
  const text = name.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim()
  if (text.length < 2) return []
  const words = text.split(' ')
  const scored: { e: string; s: number; i: number }[] = []
  GROUPS.forEach(([e, keys], i) => {
    let s = 0
    for (const k of keys) {
      if (k.includes(' ')) {
        if (text.includes(k)) s = Math.max(s, 3)
        continue
      }
      for (const w of words) {
        if (w === k) s = Math.max(s, 3)
        // still typing: "petr" finds petrol
        else if (w.length >= 3 && k.startsWith(w)) s = Math.max(s, 2)
        // a longer form: "groceries" finds grocery, "gifted" finds gift
        else if (k.length >= 4 && w.startsWith(k)) s = Math.max(s, 2)
      }
    }
    if (s) scored.push({ e, s, i })
  })
  return scored.sort((a, b) => b.s - a.s || a.i - b.i).slice(0, max).map((x) => x.e)
}

/** The quick-pick row: suggestions first, then the usual picks, no repeats. */
export function emojiRow(name: string, size = 8): string[] {
  return [...new Set([...suggestEmoji(name, size), ...DEFAULTS])].slice(0, size)
}
