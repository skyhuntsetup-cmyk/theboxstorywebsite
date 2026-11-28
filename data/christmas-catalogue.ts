// Static product data for the /christmas catalogue (app/christmas/page.tsx),
// sourced from "TBS - Christmas Gifts Catalogue 2026 - Hampers + Custom
// Items.pdf". Deliberately NOT Supabase-backed like the rest of the shop:
// these are brand-new seasonal SKUs that don't exist in the `products`
// table, and this is a one-season page — hardcoding it here means zero admin
// data-entry work and the whole catalogue ships in one deploy. If this
// becomes a recurring yearly feature, migrating it into `products` + a
// "Christmas" category (same mechanism as the Diwali/Divine collections)
// would be the natural next step.

export type ChristmasCategory =
  | "Gift Hampers"
  | "Stocking Stuffers & Stationery"
  | "Toys & Décor"
  | "Mugs & Drinkware"
  | "Personalized Frames & Ornaments";

export interface ChristmasVariant {
  label: string;
  price: number;
}

export interface ChristmasProduct {
  id: string;
  name: string;
  category: ChristmasCategory;
  description: string;
  image: string;
  /** Flat price when there's a single SKU. */
  price?: number;
  /** Size/quantity options when the item has more than one price point. */
  variants?: ChristmasVariant[];
  /** Shown as a small badge — bestsellers, limited editions, etc. */
  badge?: string;
  /** True if the order needs a customer photo and/or name to produce — the
   * cart flags these so the WhatsApp handoff message asks for them. */
  needsPersonalization?: boolean;
}

export const CHRISTMAS_PRODUCTS: ChristmasProduct[] = [
  // ---- Gift Hampers ----
  {
    id: "santas-pouch-stationery-kit",
    name: "The Santa's Pouch Stationery Kit",
    category: "Gift Hampers",
    description: "A Christmas pouch full of fun stationery for school — 2 Christmas pens, a snowman eraser, a gift-sack sharpener, a greeting card and 2 KitKats, all in a red zip pouch printed with Santa, reindeer and snowmen.",
    image: "/christmas/hampers/santas-pouch-stationery-kit.jpg",
    price: 430,
  },
  {
    id: "family-christmas-keepsake-box",
    name: "The Family Christmas Keepsake Box",
    category: "Gift Hampers",
    description: "Send a family photo and we'll turn it into a cosy Christmas-sweater caricature, framed (5x7) and ready to display — plus a gnome mug for cocoa nights, Christmas stationery and chocolates.",
    image: "/christmas/hampers/family-christmas-keepsake-box.jpg",
    price: 740,
    needsPersonalization: true,
  },
  {
    id: "little-elf-workshop-box",
    name: "The Little Elf Workshop Box",
    category: "Gift Hampers",
    description: "Your child becomes one of Santa's elves! A custom elf caricature (5x7, framed) from their photo, paired with a Santa pop-it pencil pouch, a snowman sharpener, a Christmas pen and a KitKat.",
    image: "/christmas/hampers/little-elf-workshop-box.jpg",
    price: 750,
    needsPersonalization: true,
  },
  {
    id: "santa-me-treat-box",
    name: "The Santa-Me Treat Box",
    category: "Gift Hampers",
    description: "Turn your loved one into Santa! A custom caricature (5x5, framed) of them riding Santa's scooter, with premium treats — Lindt Lindor, 4700BC Belgian chocolate caramel popcorn, Lotus Biscoff & Go and Cadbury Nutties.",
    image: "/christmas/hampers/santa-me-treat-box.jpg",
    price: 1300,
    needsPersonalization: true,
  },
  {
    id: "jolly-santa-hamper",
    name: "The Jolly Santa Hamper",
    category: "Gift Hampers",
    description: "A box full of Christmas fun for the whole family — a Santa pop-it sling bag, a festive travel tumbler, a wooden countdown calendar, a Santa & tree spoon-and-fork set, Ferrero Rocher and Pocky.",
    image: "/christmas/hampers/jolly-santa-hamper.jpg",
    price: 1400,
  },

  // ---- Stocking Stuffers & Stationery ----
  {
    id: "press-erase-erasers",
    name: "Press & Erase Erasers",
    category: "Stocking Stuffers & Stationery",
    description: "Fun press-style Christmas erasers in Santa, reindeer and snowman designs.",
    image: "/christmas/items/press-erase-erasers.jpg",
    price: 40,
  },
  {
    id: "christmas-pen",
    name: "Christmas Pen",
    category: "Stocking Stuffers & Stationery",
    description: "Festive Santa, snowman, reindeer and tree-topped pens.",
    image: "/christmas/items/christmas-pen.jpg",
    price: 40,
    badge: "New",
  },
  {
    id: "christmas-pencil-sharpener",
    name: "Christmas Pencil Sharpener",
    category: "Stocking Stuffers & Stationery",
    description: "Cute Santa, snowman, reindeer and stocking-shaped sharpeners.",
    image: "/christmas/items/christmas-pencil-sharpener.jpg",
    price: 50,
    badge: "Cute Set",
  },
  {
    id: "christmas-eraser-set",
    name: "Christmas Eraser (4-pc Set)",
    category: "Stocking Stuffers & Stationery",
    description: "Santa, tree, reindeer and snowman erasers.",
    image: "/christmas/items/christmas-eraser-set.jpg",
    variants: [
      { label: "1 pc", price: 100 },
      { label: "4 pc set", price: 350 },
    ],
  },
  {
    id: "christmas-spoon-fork-set",
    name: "Christmas Spoon & Fork Gift Set",
    category: "Stocking Stuffers & Stationery",
    description: "A Santa and Christmas-tree topped spoon & fork gift set, boxed and ready to gift.",
    image: "/christmas/items/christmas-spoon-fork-set.jpg",
    price: 160,
  },
  {
    id: "christmas-sling-bag",
    name: "Christmas Sling Bag (Santa Pop-It)",
    category: "Stocking Stuffers & Stationery",
    description: "A pop-it fidget sling bag in snowman, tree, Santa or reindeer designs.",
    image: "/christmas/items/christmas-sling-bag.jpg",
    price: 150,
    badge: "Best Seller",
  },

  // ---- Toys & Décor ----
  {
    id: "santa-pop-it-toy",
    name: "Santa Claus Pop-It Toy",
    category: "Toys & Décor",
    description: "A fun sensory pop-it toy shaped like Santa.",
    image: "/christmas/items/santa-pop-it-toy.jpg",
    price: 200,
  },
  {
    id: "christmas-piggy-bank",
    name: "Christmas Piggy Bank",
    category: "Toys & Décor",
    description: "A Santa or snowman house-shaped wooden piggy bank.",
    image: "/christmas/items/christmas-piggy-bank.jpg",
    price: 200,
    badge: "Limited Edition",
  },
  {
    id: "christmas-countdown-calendar",
    name: "Christmas Countdown Calendar",
    category: "Toys & Décor",
    description: "A wooden Santa countdown-to-Christmas calendar for the days before the 25th.",
    image: "/christmas/items/christmas-countdown-calendar.jpg",
    price: 250,
  },
  {
    id: "mini-christmas-tree",
    name: "Mini Christmas Tree (Tabletop Décor)",
    category: "Toys & Décor",
    description: "A wooden tabletop tree with little Santa, snowman and reindeer figures tucked into its shelves.",
    image: "/christmas/items/mini-christmas-tree.jpg",
    price: 300,
  },
  {
    id: "christmas-toy-train",
    name: "Christmas Toy Train Set (14 pcs)",
    category: "Toys & Décor",
    description: "A DIY sound-and-light Christmas train set with track, Santa and reindeer cars.",
    image: "/christmas/items/christmas-toy-train.jpg",
    price: 700,
    badge: "Best Seller",
  },

  // ---- Mugs & Drinkware ----
  {
    id: "christmas-travel-mug",
    name: "Christmas Travel Mug (Stainless Steel)",
    category: "Mugs & Drinkware",
    description: "An insulated snowman travel tumbler with a flip lid.",
    image: "/christmas/items/christmas-travel-mug.jpg",
    price: 450,
    badge: "Best Gift",
  },
  {
    id: "christmas-mug-gift-set",
    name: "Christmas Mug Gift Set",
    category: "Mugs & Drinkware",
    description: "A ceramic mug with a matching Christmas-tree spoon, boxed as a gift set.",
    image: "/christmas/items/christmas-mug-gift-set.jpg",
    price: 650,
    badge: "Gift Box",
  },
  {
    id: "christmas-ceramic-mug-set",
    name: "Christmas Ceramic Mug Set",
    category: "Mugs & Drinkware",
    description: "A novelty Christmas-tree shaped ceramic mug with lid.",
    image: "/christmas/items/christmas-ceramic-mug-set.jpg",
    price: 650,
    badge: "Limited Edition",
  },
  {
    id: "kids-holiday-bottles",
    name: "Kids Holiday Bottles",
    category: "Mugs & Drinkware",
    description: "Insulated stainless-steel bottles in festive prints, sized for school bags.",
    image: "/christmas/items/kids-holiday-bottles.jpg",
    price: 650,
  },
  {
    id: "gnome-mug",
    name: "Gnome Mug",
    category: "Mugs & Drinkware",
    description: "A trio of Christmas gnomes printed on a ceramic mug — pink or blue.",
    image: "/christmas/items/gnome-mug.jpg",
    price: 200,
  },
  {
    id: "what-a-year-mug-white",
    name: "What A Year Mug (White)",
    category: "Mugs & Drinkware",
    description: "A cheeky Christmas skeleton mug for the year that was.",
    image: "/christmas/items/what-a-year-mug-white.jpg",
    price: 200,
  },
  {
    id: "santas-off-duty-mug",
    name: "Santa's Off Duty Mug",
    category: "Mugs & Drinkware",
    description: "Santa, kicked back with a drink — for the off-duty gift-giver in your life.",
    image: "/christmas/items/santas-off-duty-mug.jpg",
    price: 200,
  },
  {
    id: "running-on-chai-mug",
    name: "Running On Chai & Christmas Cheer Mug",
    category: "Mugs & Drinkware",
    description: "Santa with his chai, parked on a bench with his reindeer and gift sack.",
    image: "/christmas/items/running-on-chai-mug.jpg",
    price: 200,
  },
  {
    id: "naughty-list-mug",
    name: "Naughty List? Worth It Mug",
    category: "Mugs & Drinkware",
    description: "Santa checking his list — for the gloriously naughty.",
    image: "/christmas/items/naughty-list-mug.jpg",
    price: 200,
  },
  {
    id: "cheers-mug",
    name: "Cheers, Ho Ho Mug",
    category: "Mugs & Drinkware",
    description: "A black ceramic mug for the one proposing a Christmas toast.",
    image: "/christmas/items/cheers-mug.jpg",
    price: 250,
  },
  {
    id: "what-a-year-mug-black",
    name: "What A Year Mug (Black)",
    category: "Mugs & Drinkware",
    description: "The black-ceramic edition of the cheeky skeleton mug.",
    image: "/christmas/items/what-a-year-mug-black.jpg",
    price: 250,
  },
  {
    id: "merry-christmas-reindeer-mug",
    name: "Merry Christmas Reindeer Mug",
    category: "Mugs & Drinkware",
    description: "A classic black mug with a cheerful reindeer face.",
    image: "/christmas/items/merry-christmas-reindeer-mug.jpg",
    price: 250,
  },
  {
    id: "santa-sunglasses-mug",
    name: "Cool Santa Mug",
    category: "Mugs & Drinkware",
    description: "Santa in sunglasses, waving with a gift — for the coolest person on the list.",
    image: "/christmas/items/santa-sunglasses-mug.jpg",
    price: 250,
  },
  {
    id: "dont-mess-with-me-mug",
    name: "Don't Mess With Me Mug",
    category: "Mugs & Drinkware",
    description: "A deadpan Santa with attitude, in black ceramic.",
    image: "/christmas/items/dont-mess-with-me-mug.jpg",
    price: 250,
  },
  {
    id: "custom-ho-ho-mug",
    name: "Custom Ho Ho Ho Mug",
    category: "Mugs & Drinkware",
    description: "Personalized with a name of your choice — a Christmas tree or a stacked \"ho ho ho\" design.",
    image: "/christmas/items/custom-ho-ho-mug.jpg",
    price: 250,
    needsPersonalization: true,
  },
  {
    id: "santa-family-mug",
    name: "Santa Family Mug",
    category: "Mugs & Drinkware",
    description: "Your family photo turned into a Christmas-sweater illustration on a ceramic mug.",
    image: "/christmas/items/santa-family-mug.jpg",
    price: 250,
    needsPersonalization: true,
  },
  {
    id: "swag-santa-mug",
    name: "Swag Santa Mug",
    category: "Mugs & Drinkware",
    description: "Your photo turned into a swagged-out Santa caricature with a cool reindeer sidekick.",
    image: "/christmas/items/swag-santa-mug.jpg",
    price: 250,
    needsPersonalization: true,
  },
  {
    id: "santa-caricature-mug",
    name: "Santa Caricature Mug",
    category: "Mugs & Drinkware",
    description: "Your photo turned into Santa riding his scooter, delivering gifts.",
    image: "/christmas/items/santa-caricature-mug.jpg",
    price: 250,
    needsPersonalization: true,
  },
  {
    id: "custom-name-mug",
    name: "Custom Name Mug",
    category: "Mugs & Drinkware",
    description: "A cosy gingerbread-house design personalized with any name.",
    image: "/christmas/items/custom-name-mug.jpg",
    price: 250,
    needsPersonalization: true,
  },

  // ---- Personalized Frames & Ornaments ----
  {
    id: "custom-ornament-name",
    name: "Custom Name Ornament",
    category: "Personalized Frames & Ornaments",
    description: "A wooden-and-acrylic bauble personalized with any name, in red or birchwood finish.",
    image: "/christmas/items/custom-ornament-name.jpg",
    price: 200,
    needsPersonalization: true,
  },
  {
    id: "custom-reindeer-frame",
    name: "Custom Reindeer Antler Frame",
    category: "Personalized Frames & Ornaments",
    description: "A photo frame topped with wooden reindeer antlers — holds any photo you send.",
    image: "/christmas/items/custom-reindeer-frame.jpg",
    price: 350,
    needsPersonalization: true,
  },
  {
    id: "caricature-print-kid-santa",
    name: "Caricature Print — Kid as Santa",
    category: "Personalized Frames & Ornaments",
    description: "Your child's photo turned into a Santa caricature, framed and ready to display.",
    image: "/christmas/items/caricature-print-kid-santa.jpg",
    variants: [
      { label: "4x6", price: 200 },
      { label: "5x7", price: 250 },
      { label: "6x8", price: 300 },
    ],
    needsPersonalization: true,
  },
  {
    id: "caricature-print-elf-girl",
    name: "Caricature Print — Elf Girl",
    category: "Personalized Frames & Ornaments",
    description: "Your child's photo turned into a candy-cane-carrying elf, framed and ready to display.",
    image: "/christmas/items/caricature-print-elf-girl.jpg",
    variants: [
      { label: "4x6", price: 200 },
      { label: "5x7", price: 250 },
      { label: "6x8", price: 300 },
    ],
    needsPersonalization: true,
  },
  {
    id: "caricature-print-sled-elf",
    name: "Caricature Print — Sledding Elf",
    category: "Personalized Frames & Ornaments",
    description: "Your child's photo turned into an elf sledding with a snowman and reindeer.",
    image: "/christmas/items/caricature-print-sled-elf.jpg",
    variants: [
      { label: "4x6", price: 200 },
      { label: "5x7", price: 250 },
      { label: "6x8", price: 300 },
    ],
    needsPersonalization: true,
  },
  {
    id: "caricature-print-glam-shopping",
    name: "Caricature Print — Glam Christmas Shopping",
    category: "Personalized Frames & Ornaments",
    description: "Her photo turned into a glam Mrs. Claus out on a festive shopping spree.",
    image: "/christmas/items/caricature-print-glam-shopping.jpg",
    variants: [
      { label: "4x6", price: 200 },
      { label: "5x7", price: 250 },
      { label: "6x8", price: 300 },
    ],
    needsPersonalization: true,
  },
  {
    id: "caricature-standee-couple",
    name: "Christmas Caricature Standee — Couple",
    category: "Personalized Frames & Ornaments",
    description: "A couple's photo turned into a free-standing wooden caricature cutout with a custom text plaque.",
    image: "/christmas/items/caricature-standee-couple.jpg",
    price: 550,
    needsPersonalization: true,
  },
  {
    id: "caricature-standee-him",
    name: "Christmas Caricature Standee — Him",
    category: "Personalized Frames & Ornaments",
    description: "His photo turned into a free-standing Santa caricature cutout with a custom text plaque.",
    image: "/christmas/items/caricature-standee-him.jpg",
    price: 550,
    needsPersonalization: true,
  },
  {
    id: "custom-ornament-pair",
    name: "Custom Face-Cutout Ornaments",
    category: "Personalized Frames & Ornaments",
    description: "Your photo turned into a Santa/Mrs. Claus face-cutout bauble — order solo or as a matching pair.",
    image: "/christmas/items/custom-ornament-pair.jpg",
    variants: [
      { label: "Single", price: 250 },
      { label: "Pair", price: 450 },
    ],
    needsPersonalization: true,
  },
];

export const CHRISTMAS_CATEGORIES: ChristmasCategory[] = [
  "Gift Hampers",
  "Stocking Stuffers & Stationery",
  "Toys & Décor",
  "Mugs & Drinkware",
  "Personalized Frames & Ornaments",
];
