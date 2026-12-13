import type { Policy, Product, Words } from "../server/types.ts";
const w = (en: string, rom: string, te: string): Words => ({ en, rom, te });
const rule = (
  id: string,
  title: string,
  conditions: Policy["conditions"],
  keywords: string,
  wording: Policy["wording"],
): Policy => ({
  id,
  title,
  conditions,
  keywords,
  wording,
  state: "published",
  version: 1,
  effective: "2026-12-01",
});

export const policies: Policy[] = [
  rule(
    "RET-01",
    "Returns",
    {
      days: 7,
      unused: true,
      tags: true,
      dayZero: "delivery",
      inspection: true,
    },
    "return|send it back|send back|give it back|take it back|change my mind|doesn’t fit|does not fit|too small|too big|tirigi|venakki|isthe|రిటర్న్|రిటర్ను|వెనక్కి|తిరిగి|tag attached|unused|tags|exchange policy for returns",
    {
      question: w(
        "Can I return my bag?",
        "Bag ni return cheyocha?",
        "నా బ్యాగ్ రిటర్న్ చేయవచ్చా?",
      ),
      body: w(
        "Request a standard return through day {days}, inclusive. Delivery in India is day 0. The item must be unused with original tags attached. Approval depends on inspection.",
        "Delivery aina roju day 0. Day {days} varaku return request pettachu. Item vaadakunda original tags alage undaali. Approval inspection meeda depend avuthundi.",
        "డెలివరీ అయిన రోజు 0. ఆ రోజు నుంచి {days}వ రోజు వరకు రిటర్న్ కోరవచ్చు. వస్తువు వాడకుండా అసలు ట్యాగ్‌లు అలాగే ఉండాలి. తనిఖీ తర్వాతే ఆమోదం లభిస్తుంది.",
      ),
      open: w(
        "You’re within the {days}-day return window.",
        "Meeru inka {days} rojula return gaduvulone unnaru.",
        "మీరు ఇంకా {days} రోజుల రిటర్న్ గడువులోనే ఉన్నారు.",
      ),
      when: w(
        "How many calendar days ago was it delivered? Delivery is day 0 in India.",
        "Delivery ayi enni rojulaindi? Delivery aina roju day 0.",
        "డెలివరీ అయి ఎన్ని రోజులైంది? డెలివరీ రోజు 0.",
      ),
      check: w(
        "Is the item unused with its original tags still attached?",
        "Bag vaadakunda, original tags alage unnaya?",
        "బ్యాగ్ వాడకుండా అసలు ట్యాగ్‌లు అలాగే ఉన్నాయా?",
      ),
      tag: w(
        "Are the original tags still attached?",
        "Original tags alage unnaya?",
        "అసలు ట్యాగ్‌లు అలాగే ఉన్నాయా?",
      ),
      use: w(
        "Is the item still unused?",
        "Item inka vaadaleda?",
        "వస్తువు ఇంకా వాడలేదా?",
      ),
      late: w(
        "The {days}-day standard return window has closed. Delivery counts as day 0.",
        "{days} rojula return gaduvu mugisindi. Delivery aina roju day 0.",
        "{days} రోజుల సాధారణ రిటర్న్ గడువు ముగిసింది. డెలివరీ రోజు 0.",
      ),
      used: w(
        "A used item doesn’t qualify for a standard return. It must be unused.",
        "Vaadina item ki standard return kudaradu. Item vaadakunda undaali.",
        "వాడిన వస్తువుకు సాధారణ రిటర్న్ వర్తించదు. వస్తువు వాడకుండా ఉండాలి.",
      ),
      removed: w(
        "A standard return requires the original tags to be attached.",
        "Original tags teesthe standard return kudaradu.",
        "సాధారణ రిటర్న్ కోసం అసలు ట్యాగ్‌లు అలాగే ఉండాలి.",
      ),
      review: w(
        "You can request a return review within {days} days. Approval depends on inspection.",
        "Meeru {days} rojullo return request pettachu. Final approval bag inspection meeda depend avuthundi.",
        "మీరు {days} రోజుల్లో రిటర్న్ కోసం అభ్యర్థించవచ్చు. ఆమోదం తనిఖీపై ఆధారపడి ఉంటుంది.",
      ),
    },
  ),
  rule(
    "DMG-01",
    "Damaged or incorrect items",
    { hours: 48, itemPhoto: true, packagingPhoto: true },
    "broken|damaged|damage|torn on arrival|ripped on arrival|arrived torn|arrived ripped|wrong|incorrect|defective on arrival|different item|different product|different bag|pagilindi|chirigindi|debba|thappu|tappu|పగిలి|చిరిగి|డ్యామేజ్|దెబ్బ|పాడై|తప్పు|విరిగి|వేరే వస్తువు",
    {
      question: w(
        "What if my order arrives damaged or incorrect?",
        "Wrong item leda damaged item vasthe em cheyali?",
        "దెబ్బతిన్న లేదా తప్పు వస్తువు వస్తే ఏం చేయాలి?",
      ),
      body: w(
        "Report a damaged or incorrect item within {hours} hours of delivery, including hour {hours}. Include photos of both the item and the packaging.",
        "Damage leda wrong item ayithe delivery nundi {hours} gantala lopu, chivari ganta tho saha, report cheyyandi. Item, packaging photos rendu kavali.",
        "తప్పు వస్తువు లేదా దెబ్బతిన్న వస్తువు వస్తే డెలివరీ నుంచి {hours} గంటల్లోగా, ఆ గడువుతో సహా, తెలియజేయండి. వస్తువు, ప్యాకేజింగ్ రెండింటి ఫొటోలు కావాలి.",
      ),
      when: w(
        "How many hours ago was it delivered?",
        "Delivery ayi enni gantalaindi?",
        "డెలివరీ అయి ఎన్ని గంటలైంది?",
      ),
      open: w(
        "You’re within the {hours}-hour reporting window. Report it with photos of the item and packaging.",
        "Inka {hours} gantala gaduvulo unnaru. Item, packaging photos tho report cheyyandi.",
        "మీరు ఇంకా {hours} గంటల గడువులోనే ఉన్నారు. వస్తువు, ప్యాకేజింగ్ ఫొటోలతో తెలియజేయండి.",
      ),
      late: w(
        "The {hours}-hour reporting window has passed. Ask for a support review. A replacement isn’t guaranteed. A separate warranty may still apply.",
        "{hours} gantala gaduvu mugisindi. Support review adagandi. Replacement guarantee ledu. Warranty veruga vartinchavachu.",
        "{hours} గంటల గడువు ముగిసింది. సహాయ బృందం సమీక్ష కోరవచ్చు. మార్పిడికి హామీ లేదు. విడిగా వారంటీ వర్తించవచ్చు.",
      ),
    },
  ),
  rule(
    "SHIP-01",
    "Shipping",
    {
      minimum: 999,
      fee: 69,
      minDays: 3,
      maxDays: 7,
      indiaOnly: true,
      afterDiscount: true,
    },
    "ship|deliver|courier|dispatch time|postage|freight|subtotal|cart|arrival time|arrive|reach me|free delivery|ravaali|bag eppudu|shipping|pampis|delivery|షిప్|డెలివరీ|పంపి|డెలివరి|రవాణా|కార్టు",
    {
      question: w(
        "How much is shipping and how long does it take?",
        "Shipping entha? Enni rojulu paduthundi?",
        "షిప్పింగ్ ఎంత? ఎన్ని రోజులు పడుతుంది?",
      ),
      body: w(
        "We ship only within India. Standard shipping is ₹{fee} below ₹{minimum} and free from ₹{minimum}, based on the cart subtotal after discounts. Delivery usually takes {minDays}–{maxDays} business days after dispatch. No date is guaranteed.",
        "India lo maatrame delivery. Discount tarvata subtotal ₹{minimum} kanna takkuva ayithe ₹{fee}, lekapothe free. Dispatch tarvata saadharananga {minDays}–{maxDays} business days padutundi. Date guarantee ledu.",
        "భారతదేశంలో మాత్రమే డెలివరీ. తగ్గింపు తర్వాత మొత్తం ₹{minimum} కంటే తక్కువైతే ₹{fee}, లేదంటే ఉచితం. పంపిన తర్వాత సాధారణంగా {minDays}–{maxDays} పనిదినాలు పడుతుంది. తేదీకి హామీ లేదు.",
      ),
      paid: w(
        "Standard shipping within India costs ₹{fee}. Your discounted subtotal is below ₹{minimum}.",
        "India lo shipping ₹{fee}. Discount tarvata subtotal ₹{minimum} kanna takkuva.",
        "భారతదేశంలో షిప్పింగ్ ₹{fee}. తగ్గింపు తర్వాత మొత్తం ₹{minimum} కంటే తక్కువ.",
      ),
      free: w(
        "Standard shipping within India is free. Your discounted subtotal reaches ₹{minimum}.",
        "India lo shipping free. Discount tarvata subtotal kanisam ₹{minimum} undi.",
        "భారతదేశంలో షిప్పింగ్ ఉచితం. తగ్గింపు తర్వాత మొత్తం కనీసం ₹{minimum} ఉంది.",
      ),
      when: w(
        "Delivery normally takes {minDays}–{maxDays} business days after dispatch within India. We can’t guarantee a specific date.",
        "India lo dispatch tarvata saadharananga {minDays}–{maxDays} business days paduthundi. Date guarantee ledu.",
        "భారతదేశంలో పంపిన తర్వాత సాధారణంగా {minDays}–{maxDays} పనిదినాలు పడుతుంది. తేదీకి హామీ లేదు.",
      ),
    },
  ),
  rule(
    "CAN-01",
    "Cancellations",
    { beforeDispatch: true },
    "cancel|stop my order|stop shipment|call off|withdraw order|రద్దు|క్యాన్సిల్|కాన్సిల్|raddu",
    {
      question: w(
        "Can I cancel an order?",
        "Order cancel cheyocha?",
        "ఆర్డర్ రద్దు చేయవచ్చా?",
      ),
      body: w(
        "You can request cancellation before dispatch. Once dispatched, an order cannot be cancelled.",
        "Dispatch avvakamundu cancellation adagachu. Dispatch ayyaka cancel cheyyaleru.",
        "పంపే ముందు రద్దు కోరవచ్చు. పంపిన తర్వాత ఆర్డర్ రద్దు చేయలేరు.",
      ),
      sent: w(
        "The order has already been dispatched, so it cannot be cancelled. Check the return conditions after delivery.",
        "Dispatch ayipoyindi kabatti cancel cheyyaleru. Delivery tarvata return conditions choodandi.",
        "ఇప్పటికే పంపిన ఆర్డర్ రద్దు చేయలేరు. డెలివరీ తర్వాత రిటర్న్ నిబంధనలు చూడండి.",
      ),
      before: w(
        "You can request cancellation before dispatch using the demo support form.",
        "Dispatch mundu demo support form lo cancellation request pettachu.",
        "పంపే ముందు డెమో సహాయ ఫారమ్‌లో రద్దు కోరవచ్చు.",
      ),
      when: w(
        "Has your order been dispatched yet?",
        "Mee order dispatch ayinda?",
        "మీ ఆర్డర్ ఇప్పటికే పంపారా?",
      ),
    },
  ),
  rule(
    "REF-01",
    "Refunds",
    {
      minDays: 5,
      maxDays: 7,
      from: "inspection approval",
      originalPayment: true,
    },
    "refund|money back|credit back|money returned|reimbursement|paisa|dabbulu|dabbu|amount back|రిఫండ్|రిఫండు|డబ్బు|చెల్లింపు తిరిగి",
    {
      question: w(
        "When will I get my refund?",
        "Refund eppudu vasthundi?",
        "నా రిఫండ్ ఎప్పుడు వస్తుంది?",
      ),
      body: w(
        "Allow {minDays}–{maxDays} business days from approval after inspection for a refund to the original payment method. Pickup and delivery don’t start that clock.",
        "Inspection lo return approve ayyaka, mee original payment method ki refund raavadaniki {minDays}–{maxDays} business days paduthundi. Pickup leda delivery nundi kaadu.",
        "తనిఖీ తర్వాత రిటర్న్ ఆమోదించిన తేదీ నుంచి {minDays}–{maxDays} పనిదినాల్లో అసలు చెల్లింపు పద్ధతికే రిఫండ్ వస్తుంది. పికప్ లేదా డెలివరీ తేదీ నుంచి కాదు.",
      ),
    },
  ),
  rule(
    "WAR-01",
    "Warranty",
    {
      months: 6,
      proof: true,
      coverage: "seams and zippers",
      exclusions: "wear, misuse, accidental cuts",
    },
    "warranty|guarantee on|defect|seam|stitch|zipper|zip broke|tear|repair|wear and tear|misuse|cut|వారంటీ|కుట్టు|జిప్|లోపం|kuttu|vaaranti",
    {
      question: w(
        "What does the warranty cover?",
        "Warranty deniki untundi?",
        "వారంటీ దేనికి వర్తిస్తుంది?",
      ),
      body: w(
        "The {months}-month warranty from delivery covers manufacturing defects in seams and zippers. Normal wear, misuse and accidental cuts are excluded. Bring proof of purchase for review.",
        "Delivery nundi {months} nelala warranty seams, zippers lo manufacturing defects ki untundi. Normal wear, misuse, accidental cuts cover kaavu. Review ki konna proof kavali.",
        "డెలివరీ నుంచి {months} నెలల వారంటీ కుట్టు, జిప్పుల తయారీ లోపాలకు వర్తిస్తుంది. సాధారణ అరుగుదల, తప్పుడు వాడకం, ప్రమాదవశాత్తు కోతలకు వర్తించదు. సమీక్షకు కొనుగోలు రుజువు కావాలి.",
      ),
      late: w(
        "That is outside the {months}-month warranty from delivery. You can still ask for support review.",
        "Delivery nundi {months} nelala warranty gaduvu mugisindi. Support review adagachu.",
        "డెలివరీ నుంచి {months} నెలల వారంటీ గడువు ముగిసింది. సహాయం కోసం సమీక్ష కోరవచ్చు.",
      ),
      excluded: w(
        "Normal wear, misuse and accidental cuts are excluded from the warranty.",
        "Normal wear, misuse, accidental cuts ki warranty vartinchadu.",
        "సాధారణ అరుగుదల, తప్పుడు వాడకం, ప్రమాదవశాత్తు కోతలకు వారంటీ వర్తించదు.",
      ),
    },
  ),
  rule(
    "HELP-01",
    "Support",
    { start: 9, end: 18, days: "Monday to Saturday", timezone: "Asia/Kolkata" },
    "support|contact|help|talk to|agent|ticket|representative|open on|hours of operation|sunday|phone number|customer care|customer service|సహాయం|సపోర్ట్|సమయం|టికెట్|samayam|helpdesk",
    {
      question: w(
        "When is support available?",
        "Support eppudu untundi?",
        "సహాయం ఎప్పుడు అందుబాటులో ఉంటుంది?",
      ),
      body: w(
        "Support hours are Monday to Saturday, {startTime}–{endTime} IST. Sunday is closed. Use the demo support form on this site. No real reply or response time is promised.",
        "Monday nundi Saturday varaku {startTime}–{endTime} IST. Sunday selavu. Ikkada demo support form vaadandi. Nijamaina reply leda response time guarantee ledu.",
        "సోమవారం నుంచి శనివారం వరకు {startTime}–{endTime} IST. ఆదివారం సెలవు. ఇక్కడ డెమో సహాయ ఫారమ్ వాడండి. నిజమైన సమాధానం లేదా సమయానికి హామీ లేదు.",
      ),
    },
  ),
];

export const company = {
  id: "ABOUT",
  keywords:
    "vennora|who are you|tara|your company|based in|location|brand|hyderabad|about you|mee company|మీ కంపెనీ|ఎక్కడ|వెన్నోరా|హైదరాబాద్",
  wording: w(
    "Vennora Packs is a fictional brand based in Hyderabad, India. We design bags and travel accessories for students, commuters and weekend travellers. Tara is our product and policy assistant.",
    "Vennora Packs Hyderabad lo unna oka kalpita brand. Students, commuters, weekend travellers kosam bags, travel accessories design chestham. Tara maa products, policies gurinchi chepthundi.",
    "వెన్నోరా ప్యాక్స్ హైదరాబాద్‌లోని కల్పిత బ్రాండ్. విద్యార్థులు, ఉద్యోగులు, ప్రయాణికుల కోసం బ్యాగులు, ప్రయాణ సామగ్రి రూపొందిస్తాం. తార మా ఉత్పత్తులు, నిబంధనల గురించి చెబుతుంది.",
  ),
};
export const products: Product[] = [
  {
    id: "metro",
    name: "Metro 18L",
    kind: "Laptop backpack",
    price: 1499,
    colour: "Charcoal",
    description:
      "A slim, padded laptop carry for the metro ride and the walk to work.",
    specs: {
      Capacity: "18 L",
      Sleeve: "Up to 15.6-inch laptop",
      Size: "43 × 29 × 15 cm",
      Weight: "620 g",
      Material: "600D polyester",
      Pockets: "Quick-access front zip and two side pockets",
    },
    keywords: "metro|laptop|18l|commute|office|work bag|మెట్రో|ల్యాప్‌టాప్",
  },
  {
    id: "campus",
    name: "Campus 24L",
    kind: "Daypack",
    price: 1299,
    colour: "Sandstone",
    description:
      "Room for a full day of classes, with a front pocket for the things you reach for most.",
    specs: {
      Capacity: "24 L",
      Sleeve: "Up to 14-inch laptop",
      Size: "45 × 31 × 18 cm",
      Weight: "590 g",
      Material: "Cotton canvas",
      Pockets: "Front organizer and two bottle pockets",
    },
    keywords:
      "campus|24l|student bag|college|classes|daypack|school|క్యాంపస్|కాలేజీ",
  },
  {
    id: "ridge",
    name: "Ridge 32L",
    kind: "Travel pack",
    price: 2499,
    colour: "Forest olive",
    description:
      "Pack for a weekend away. Side compression straps keep the load close on a long walk.",
    specs: {
      Capacity: "32 L",
      Size: "52 × 32 × 21 cm",
      Weight: "930 g",
      Material: "Ripstop polyester",
      Harness: "Padded straps and breathable back panel",
      Pockets: "Dual mesh sides and a front stash pocket",
    },
    keywords: "ridge|32l|hike|trek|weekend|travel pack|రిడ్జ్|ట్రావెల్ బ్యాగ్",
  },
  {
    id: "loop",
    name: "Loop",
    kind: "Sling bag",
    price: 799,
    colour: "Burnt orange",
    description:
      "A crossbody for keys, a phone and a wallet when you want to travel light.",
    specs: {
      Capacity: "3 L",
      Size: "30 × 15 × 8 cm",
      Weight: "185 g",
      Material: "Woven nylon",
      Strap: "Adjustable crossbody strap",
      Pockets: "Main zip and inner slip pocket",
    },
    keywords: "loop|sling|crossbody|3l|లూప్|స్లింగ్",
  },
  {
    id: "zip",
    name: "Zip",
    kind: "Tech pouch",
    price: 499,
    colour: "Midnight navy",
    description:
      "Keep chargers, cables and small devices together in a compact padded case.",
    specs: {
      Capacity: "1.5 L",
      Size: "22 × 13 × 6 cm",
      Weight: "115 g",
      Material: "Polyester twill",
      Inside: "Elastic cable loops and mesh divider",
    },
    keywords: "zip|tech pouch|charger|cable|organizer|pouch|పౌచ్",
  },
  {
    id: "fold",
    name: "Fold",
    kind: "Packing cubes",
    price: 699,
    colour: "Sage",
    description:
      "Three mesh-top cubes separate clean layers, loose socks and everything in between.",
    specs: {
      Quantity: "Set of 3",
      Large: "38 × 27 × 10 cm",
      Medium: "30 × 22 × 9 cm",
      Small: "23 × 16 × 8 cm",
      Weight: "260 g total",
      Material: "Ripstop polyester and mesh",
    },
    keywords: "fold|packing|cube|luggage|organise clothes|క్యూబ్|ప్యాకింగ్",
  },
];
