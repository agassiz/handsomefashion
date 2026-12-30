// 专题页文案：对应买家常搜的具体款式。筛选规则在 style-rules.json（astro.config.mjs 也要读取）。
// 内容依据目录里的真实面料、版型和工艺编写，每页单独写，不套模板。
export interface StylePageCopy {
  heading: string;
  /** 侧栏和链接用的短名称 */
  label: string;
  title: string;
  description: string;
  intro: string[];
  choices: { title: string; text: string }[];
  faq: { question: string; answer: string }[];
  /** 相关指南（src/content/news 的文件名） */
  guides: string[];
}

export const STYLE_PAGES: Record<string, StylePageCopy> = {
  'chenille-varsity-jackets': {
    heading: 'Custom Chenille Varsity Jackets',
    label: 'Chenille Varsity Jackets',
    title: 'Custom Chenille Varsity Jackets Manufacturer',
    description:
      'Custom letterman jackets with chenille letters and patches, made in Dongguan, China. Wool-blend or faux leather body, your artwork, MOQ 50 pcs per style.',
    intro: [
      'Chenille is the looped, towel-like yarn behind the classic letterman patch. It gives letters and mascots a raised surface you can see from across a room, which is why it remains the first choice for varsity jackets.',
      'Most styles below use a wool-blend body in a regular fit, and some have a faux leather body. Replace the letters, numbers and patches with your own, then choose the body, sleeve and ribbing colors.',
    ],
    choices: [
      { title: 'Letter size', text: 'Chenille needs room. Bold block letters and simple shapes read clearly, while thin lines and small text fill in. Use flat embroidery for names, dates and fine detail.' },
      { title: 'Felt backing', text: 'Patches normally sit on one or two layers of felt. A second layer in a contrast color gives the outline that makes a letter stand out.' },
      { title: 'Placement', text: 'A single chest letter keeps the cost down. Sleeve numbers and a full back piece add impact, and each extra position adds work.' },
    ],
    faq: [
      { question: 'What is the minimum order for chenille varsity jackets?', answer: 'The minimum is 50 pieces per style and color, and the quantity can be split across your size range.' },
      { question: 'Can chenille and embroidery be used on the same jacket?', answer: 'Yes. A common combination is a chenille chest letter with flat embroidery for the name or year.' },
      { question: 'How long does an order take?', answer: 'Samples usually take 3-7 days after the artwork and measurements are confirmed. Bulk production takes 18-25 days, and shipping time is added on top.' },
    ],
    guides: ['custom-varsity-jacket-moq-cost-timeline', 'custom-varsity-jackets-guide'],
  },
  'faux-leather-varsity-jackets': {
    heading: 'Custom Faux Leather Varsity Jackets',
    label: 'Faux Leather Varsity Jackets',
    title: 'Custom Faux Leather Varsity Jackets - MOQ 50',
    description:
      'Custom varsity and letterman jackets in PU faux leather with embroidery, applique or chenille patches. Your colors, lining and labels. MOQ 50 pcs per style.',
    intro: [
      'These letterman and bomber jackets are made in PU faux leather instead of wool. The smooth surface gives colors more shine, resists light rain and makes contrast sleeves look crisp.',
      'Embroidery is the most common decoration in this group, followed by applique and chenille patches. Colors run from black and brown to teal, orange and royal blue.',
    ],
    choices: [
      { title: 'Full PU or mixed body', text: 'A full PU jacket has one consistent surface. If you prefer the traditional look, pair PU sleeves with a wool-blend body.' },
      { title: 'Decoration', text: 'Needle holes stay visible in PU, so artwork should be final before sewing. Applique covers large areas with fewer stitches than dense embroidery.' },
      { title: 'Surface', text: 'Choose a smooth finish for a clean team look, or a distressed one if the jacket should look worn from the first day.' },
    ],
    faq: [
      { question: 'Is this real leather?', answer: 'No. The jackets on this page are made in PU, a synthetic faux leather. Contact us if you need a quote for another material.' },
      { question: 'How should customers clean a PU jacket?', answer: 'Wipe it with a damp cloth and let it dry away from direct heat. The care label should follow the fabric used for your order.' },
      { question: 'Can I order 50 jackets in two colors?', answer: 'The minimum is 50 pieces per style and color, so two colors means 100 pieces.' },
    ],
    guides: ['faux-leather-jacket-material-guide', 'custom-varsity-jacket-moq-cost-timeline'],
  },
  'screen-print-hoodies': {
    heading: 'Custom Screen Print Hoodies',
    label: 'Screen Print Hoodies',
    title: 'Custom Screen Print Hoodies Manufacturer',
    description:
      'Custom printed hoodies in cotton and cotton-blend fleece, pullover or zip-up, with chest, back and sleeve prints. Your labels. MOQ 50 pcs per style.',
    intro: [
      'Screen printing pushes ink through a mesh, one screen per color. It gives strong, solid color on fleece and becomes better value as the quantity goes up.',
      'The styles below are mostly oversized and relaxed hoodies in cotton fleece and cotton-blend fleece. Use one as a base and replace the graphic with your own artwork.',
    ],
    choices: [
      { title: 'Number of colors', text: 'Every color needs its own screen, so one to three colors is the most economical range. Fine gradients and photos may need a different print method.' },
      { title: 'Print position', text: 'Chest and back prints are simple to place. Prints that cross a zipper, pocket or seam need to be planned before the panels are sewn.' },
      { title: 'Fabric surface', text: 'A smooth, tightly knitted face holds sharp edges. Textured or heavily washed fabric gives a softer, more vintage print.' },
    ],
    faq: [
      { question: 'What artwork files do you need?', answer: 'Vector files such as AI, EPS or PDF are best. Layered PSD files at 300 DPI also work.' },
      { question: 'Can you match my brand colors?', answer: 'Yes. Send Pantone codes for the print and the fabric, and approve the result on a sample before bulk production.' },
      { question: 'What is the minimum order?', answer: 'The minimum is 50 pieces per style and color, split across your size range.' },
    ],
    guides: ['hoodie-fabric-weight-gsm-guide', 'embroidery-print-and-rhinestones'],
  },
  'applique-hoodies': {
    heading: 'Custom Applique Hoodies',
    label: 'Applique Hoodies',
    title: 'Custom Applique Hoodies Manufacturer - MOQ 50',
    description:
      'Custom hoodies with sewn-on applique letters, numbers and patches in fleece and French terry. Oversized, relaxed or boxy fit. MOQ 50 pcs per style.',
    intro: [
      'Applique means cutting a shape from a second fabric and stitching it onto the garment. It gives large letters depth and texture without the weight of solid embroidery.',
      'You will find plush numbers, raised letters, stars and patchwork graphics below, on cotton fleece, French terry and cotton-blend fleece.',
    ],
    choices: [
      { title: 'Patch fabric', text: 'Felt gives a clean collegiate edge, plush or sherpa adds height, and twill keeps the surface flat. The patch should wash in the same way as the hoodie.' },
      { title: 'Edge finish', text: 'A satin stitch looks neat and seals the edge. A raw edge frays slightly with wear, which suits distressed designs.' },
      { title: 'Hoodie weight', text: 'Large patches can make thin fabric sag. We suggest 400 GSM or above for heavy applique.' },
    ],
    faq: [
      { question: 'What is the difference between applique and chenille?', answer: 'Applique is cut fabric stitched onto the garment. Chenille is made from looped yarn and feels like a towel. Both are raised, and they can be combined.' },
      { question: 'Is applique suitable for small logos?', answer: 'It works best for bold shapes and short words. For small logos, flat embroidery keeps the detail clearer.' },
      { question: 'Can I see the applique before bulk production?', answer: 'Yes. A sample lets you check the patch fabric, stitch and position before you approve the order.' },
    ],
    guides: ['embroidery-print-and-rhinestones', 'hoodie-fabric-weight-gsm-guide'],
  },
  'acid-wash-hoodies': {
    heading: 'Custom Acid Wash Hoodies',
    label: 'Acid Wash Hoodies',
    title: 'Custom Acid Wash Hoodies Manufacturer - MOQ 50',
    description:
      'Custom acid wash hoodies in cotton and cotton-blend fleece, with print, embroidery or patches over the wash. Oversized and boxy fits. MOQ 50 pcs.',
    intro: [
      'An acid wash removes color unevenly to leave light and dark marbling, so every hoodie comes out slightly different. That faded, already-worn look is what customers are paying for.',
      'Charcoal, black and blue are the most common base colors in this group, usually in an oversized fit. Lavender, burgundy and brown versions show how far the color can move.',
    ],
    choices: [
      { title: 'Fabric', text: 'Cotton-rich fleece takes the wash more strongly than high-polyester blends. A heavier fabric also survives the process better.' },
      { title: 'Print before or after', text: 'Printing before the wash fades the graphic with the fabric. Printing after keeps it bright. Decide which look you want before sampling.' },
      { title: 'Shade range', text: 'Approve a light limit and a dark limit instead of a single garment, because pieces will vary within one batch.' },
    ],
    faq: [
      { question: 'Will every hoodie look the same?', answer: 'No. Variation is part of the finish. We agree the acceptable range with you on samples before bulk production.' },
      { question: 'Does acid washing change the size?', answer: 'Washing can shrink cotton fabric, so measurements should be checked after the wash. State in your tech pack that the size chart is for the washed garment.' },
      { question: 'What is the minimum order?', answer: 'The minimum is 50 pieces per style and color.' },
    ],
    guides: ['acid-wash-garment-wash-pigment-dye', 'washed-heavyweight-hoodies'],
  },
  'distressed-faux-leather-jackets': {
    heading: 'Custom Distressed Faux Leather Jackets',
    label: 'Distressed Faux Leather Jackets',
    title: 'Custom Distressed Faux Leather Jackets',
    description:
      'Custom distressed biker, moto and bomber jackets in leather-look fabric. Vintage brown, charcoal and olive finishes, your trims. MOQ 50 pcs per style.',
    intro: [
      'A distressed finish gives a new jacket the rubbed edges and uneven tone of an old one. It suits biker, moto and bomber shapes, where a perfectly smooth surface can look flat.',
      'Brown is by far the most common color here, alongside charcoal, olive and sand. Most styles use leather-look fabric in a regular fit.',
    ],
    choices: [
      { title: 'Level of wear', text: 'Light rubbing along the seams stays easy to wear. Heavy all-over cracking is a statement. Send a reference photo, because words like "vintage" mean different things to different people.' },
      { title: 'Hardware', text: 'Antique brass and gunmetal zippers match a worn surface better than bright silver.' },
      { title: 'Lining', text: 'A plain lining keeps the cost down. A printed or quilted one adds warmth and gives your brand a second place to show up.' },
    ],
    faq: [
      { question: 'Will the distressed surface keep changing?', answer: 'It can develop further with wear, mostly at the elbows, cuffs and seams. Ask for a sample and test it the way your customers would use it.' },
      { question: 'Is it real leather?', answer: 'No. These styles use synthetic leather-look and PU fabrics.' },
      { question: 'Can I add embroidery or patches?', answer: 'Yes. Keep the artwork away from the most heavily distressed areas so the edges stay clean.' },
    ],
    guides: ['faux-leather-jacket-material-guide', 'fall-outerwear-production-calendar'],
  },
  'printed-tracksuits-sweat-sets': {
    heading: 'Custom Printed Tracksuits & Sweat Sets',
    label: 'Printed Tracksuits & Sets',
    title: 'Custom Printed Tracksuits & Sweat Sets',
    description:
      'Custom printed tracksuits and sweat sets in fleece or nylon, with matching artwork on the top and pants. Your colors and labels. MOQ 50 pcs per style.',
    intro: [
      'A printed set sells as one look and gives you two canvases. These styles carry a graphic across the top and the pants, from small matching logos to large lettering down the leg.',
      'Choose cotton or cotton-blend fleece for a warm sweat set, or nylon for a light track style with piping and contrast panels.',
    ],
    choices: [
      { title: 'Fleece or nylon', text: 'Fleece is soft and prints with solid coverage. Nylon is lighter and shinier, and needs an ink made for smooth synthetic fabric.' },
      { title: 'Artwork balance', text: 'If the top has a large graphic, a small logo on the pants is often enough. Long prints down the leg should be placed before the side seam is sewn.' },
      { title: 'Color matching', text: 'The top and pants should be cut from the same dye lot. Ask for this in your order, especially with washed colors.' },
    ],
    faq: [
      { question: 'Does the minimum count a set as one piece or two?', answer: 'The minimum is 50 per style and color. Tell us how many tops and pants you need when you ask for a quote, and we will confirm how your set is counted.' },
      { question: 'Can customers choose different sizes for the top and pants?', answer: 'Yes, if the set is packed that way. Give us a separate size breakdown for the tops and the pants.' },
      { question: 'How long does production take?', answer: 'Bulk production takes 18-25 days after the sample is approved. Shipping time is separate.' },
    ],
    guides: ['build-a-capsule-from-one-fabric', 'hoodie-fabric-weight-gsm-guide'],
  },
  'graphic-tees': {
    heading: 'Custom Graphic Tees',
    label: 'Graphic Tees',
    title: 'Custom Graphic Tees Manufacturer - MOQ 50',
    description:
      'Custom screen print T-shirts in cotton jersey, waffle knit and mesh, in short and long sleeves. Oversized fits, your labels. MOQ 50 pcs per style.',
    intro: [
      'A graphic tee is often the first product a streetwear label makes. The fabric and fit decide whether it feels like merch or like fashion, so choose those as carefully as the artwork.',
      'Below are short and long sleeve styles, most of them oversized, in cotton jersey, waffle knit and polyester mesh.',
    ],
    choices: [
      { title: 'Fabric weight', text: 'A heavier jersey holds a boxy shape and hides more. A lighter one drapes and suits hot weather. Ask to compare two weights before you decide.' },
      { title: 'Print feel', text: 'Water-based ink is softer to the touch. Thicker ink stays brighter on dark fabric. Stretch a printed sample gently to see how each behaves.' },
      { title: 'Neck and labels', text: 'A thick ribbed collar gives a premium look. A printed neck label removes the scratchy tag and carries your brand.' },
    ],
    faq: [
      { question: 'Can I print a different design on each part of a 50-piece order?', answer: 'The minimum applies to each style and color. Several graphics on the same shirt may be possible, so send all the artwork together and we will confirm.' },
      { question: 'Do you use blank shirts or make them from fabric?', answer: 'Our tees are cut and sewn to order, so you can change the fit, fabric, collar and labels as well as the print.' },
      { question: 'What size range is available?', answer: 'Most styles are offered from XS to 3XL, and custom grading is available.' },
    ],
    guides: ['embroidery-print-and-rhinestones', 'what-to-include-in-a-tech-pack'],
  },
  'zip-up-hoodies': {
    heading: 'Custom Zip-Up Hoodies',
    label: 'Zip-Up Hoodies',
    title: 'Custom Zip-Up Hoodies Manufacturer - MOQ 50',
    description:
      'Custom zip-up hoodies with your logo in cotton fleece and French terry. Screen print, applique, embroidery or acid wash. MOQ 50 pcs per style.',
    intro: [
      'A full zip changes how a hoodie is worn and how it is decorated. It layers easily over a tee, and the front becomes two panels, so the artwork has to work open as well as closed.',
      'This is our largest hoodie group. Most styles are relaxed or oversized in cotton fleece and cotton-blend fleece, with some boxy and cropped shapes.',
    ],
    choices: [
      { title: 'Zipper', text: 'Metal teeth look heavier and suit washed fabric. Nylon coil is lighter and more flexible. A two-way zip lets the wearer open the hem, and a custom puller is an easy place for your logo.' },
      { title: 'Artwork across the zip', text: 'A graphic split by the zipper needs careful matching on both panels. If you want a simpler start, use the left chest, the sleeves or the back.' },
      { title: 'Hood', text: 'A double-layer hood stands up better and hides the inside of the fabric. Check its shape with the zip fully closed, because that is where weak patterns show.' },
    ],
    faq: [
      { question: 'What is the minimum order for custom zip-up hoodies?', answer: 'The minimum is 50 pieces per style and color, split across your size range.' },
      { question: 'Can the zipper go all the way over the hood?', answer: 'It can be discussed as a custom pattern. Send a reference photo so we can confirm the construction and make a sample.' },
      { question: 'How do you stop the front from waving?', answer: 'Waving usually comes from the fabric stretching while the zipper is sewn, or from shrinkage after washing. Check the front on a washed sample before you approve bulk production.' },
    ],
    guides: ['hoodie-fabric-weight-gsm-guide', 'acid-wash-garment-wash-pigment-dye'],
  },
  'embroidered-hoodies': {
    heading: 'Custom Embroidered Hoodies',
    label: 'Embroidered Hoodies',
    title: 'Custom Embroidered Hoodies Manufacturer',
    description:
      'Custom embroidered hoodies with chest logos, raised script and back artwork. Pullover or zip-up in fleece and French terry. MOQ 50 pcs per style.',
    intro: [
      'Embroidery holds its color and texture for years, which makes a simple logo look more considered than a print of the same size. It is a strong choice for a brand mark you plan to repeat every season.',
      'The styles below range from a small chest logo to raised script, tonal flames and a dragon across the back, on pullover and zip-up bodies.',
    ],
    choices: [
      { title: 'Flat or raised', text: 'Flat stitching keeps small details readable. Raised embroidery uses foam under the thread, so it needs thick, simple letters.' },
      { title: 'Size and stitch count', text: 'Cost follows the number of stitches more than the number of colors. A large filled shape can cost more than several small logos, and applique may be a better option.' },
      { title: 'Backing', text: 'A backing keeps the fabric flat while it is stitched. Ask for a soft one, or a cover over the inside, when the logo sits against the skin.' },
    ],
    faq: [
      { question: 'Can embroidery go on the front and back?', answer: 'Yes. Each position is quoted separately, so send the size of every logo with your artwork.' },
      { question: 'What file do you need for embroidery?', answer: 'A vector file such as AI, EPS or PDF is best. The artwork is then converted into a stitch file, and you check the result on a sample.' },
      { question: 'Will embroidery pucker the fabric?', answer: 'It can on thin fabric or with very dense stitching. A heavier fleece and the right backing reduce the risk.' },
    ],
    guides: ['embroidery-print-and-rhinestones', 'what-to-include-in-a-tech-pack'],
  },
  'rhinestone-studded-hoodies': {
    heading: 'Custom Rhinestone & Studded Hoodies',
    label: 'Rhinestone & Studded Hoodies',
    title: 'Custom Rhinestone & Studded Hoodies Manufacturer',
    description:
      'Custom hoodies with rhinestones or metal studs on the chest, hood, pockets and sleeves, often over a washed fabric. MOQ 50 pcs per style.',
    intro: [
      'Stones and studs catch the light in a way that ink and thread cannot. Rhinestones sparkle, while metal studs give a flatter, tougher shine.',
      'Metal studs appear on most of the hoodies below, usually along the sleeves and pockets, and a smaller group uses rhinestones. Many combine them with applique or a print, in an oversized fit.',
    ],
    choices: [
      { title: 'Rhinestone or stud', text: 'Rhinestones suit scattered patterns and glowing outlines. Studs suit straight lines, pocket edges and lettering. Both can be used on one hoodie.' },
      { title: 'Coverage', text: 'The number of stones drives the cost and the weight. Covering the sleeves or the hood first gives a strong effect without filling the whole body.' },
      { title: 'Wash order', text: 'Stones and studs normally go on after a garment wash, so the finish stays bright. Tell us early if you want a worn metal look.' },
    ],
    faq: [
      { question: 'Will the rhinestones fall off?', answer: 'Any stone can come loose with rough washing. Wash and rub a sample before approving bulk, and tell customers to wash the hoodie inside out in cold water.' },
      { question: 'Can I choose the stone color and size?', answer: 'Yes. Send the color, the size and a layout drawing that shows the spacing, and we will confirm what is available.' },
      { question: 'What is the minimum order?', answer: 'The minimum is 50 pieces per style and color.' },
    ],
    guides: ['embroidery-print-and-rhinestones', 'hoodie-fabric-weight-gsm-guide'],
  },
  'bomber-jackets': {
    heading: 'Custom Bomber Jackets',
    label: 'Bomber Jackets',
    title: 'Custom Bomber Jackets With Logo - Manufacturer',
    description:
      'Custom bomber jackets with your logo in nylon, canvas, denim, faux leather and suede-look fabric. Your lining, ribbing and trims. MOQ 50 pcs per style.',
    intro: [
      'A bomber is defined by its short body, ribbed cuffs and hem, and a zip or snap front. Change the fabric and the same shape moves from a light flight jacket to a heavy winter piece.',
      'The range below covers nylon, canvas and denim along with leather-look, PU and suede-look styles, mostly in a regular fit.',
    ],
    choices: [
      { title: 'Shell fabric', text: 'Nylon is light and gives the classic flight look. Canvas and denim take a garment wash well. Faux leather and suede-look fabric feel dressier and need no wash effect.' },
      { title: 'Lining and filling', text: 'An unpadded lining suits spring and layering. Padding adds warmth and volume, so measure the sample with the filling inside. A bright lining is a low-risk way to add your brand color.' },
      { title: 'Collar and ribbing', text: 'A rib collar keeps the flight-jacket look, while corduroy or pile collars look warmer. Match the rib color to the shell for a clean finish, or contrast it for a team feel.' },
    ],
    faq: [
      { question: 'What is the difference between a bomber and a varsity jacket?', answer: 'A varsity jacket usually has contrast sleeves, a snap front and patches. A bomber is often one color with a zip front and less decoration. The two can be mixed.' },
      { question: 'Where can I place my logo?', answer: 'Common positions are the left chest, the sleeve and the back. Embroidery works on most shells, and an embossed logo is possible on faux leather.' },
      { question: 'What is the minimum order for custom bomber jackets?', answer: 'The minimum is 50 pieces per style and color.' },
    ],
    guides: ['fall-outerwear-production-calendar', 'faux-leather-jacket-material-guide'],
  },
  'quarter-zip-sweatshirts': {
    heading: 'Custom Quarter-Zip Sweatshirts',
    label: 'Quarter-Zip Sweatshirts',
    title: 'Custom Quarter-Zip Sweatshirts With Logo',
    description:
      'Custom quarter-zip and half-zip pullovers with your logo in fleece, sherpa, waffle and stretch knit. Embroidery or print. MOQ 50 pcs per style.',
    intro: [
      'A quarter-zip sits between a sweatshirt and a jacket. It looks tidy enough for work or travel, and the stand collar makes it warmer than a crewneck.',
      'Styles include brushed fleece, sherpa, waffle knit and a few stretch performance knits, in regular, relaxed and oversized fits.',
    ],
    choices: [
      { title: 'Zip length', text: 'A quarter zip opens to the upper chest and leaves more room for a front graphic. A half zip is easier to put on and vents better.' },
      { title: 'Collar', text: 'The collar should stand up when closed and lie flat when open. A contrast lining shows only when unzipped, which is a subtle place for a second color.' },
      { title: 'Fabric', text: 'Fleece and sherpa are warm and casual. Waffle knit adds texture at a lighter weight. A polyester-spandex knit suits sports and golf.' },
    ],
    faq: [
      { question: 'Is a quarter-zip suitable for company or team orders?', answer: 'Yes. A small embroidered chest logo is the usual choice, and names or numbers can be discussed when you send the order list.' },
      { question: 'Can the zipper match my brand color?', answer: 'Yes. Send a Pantone code for the tape and choose the teeth and puller finish. Check the color on the sample.' },
      { question: 'What is the minimum order?', answer: 'The minimum is 50 pieces per style and color, split across your size range.' },
    ],
    guides: ['company-merch-employees-actually-wear', 'hoodie-fabric-weight-gsm-guide'],
  },
  'wide-leg-sweatpants': {
    heading: 'Custom Wide-Leg & Baggy Sweatpants',
    label: 'Wide-Leg & Baggy Sweatpants',
    title: 'Custom Wide-Leg & Baggy Sweatpants Manufacturer',
    description:
      'Custom wide-leg and baggy sweatpants for men in fleece and French terry, plus nylon and woven pants. Leg prints, patches and washes. MOQ 50 pcs.',
    intro: [
      'A wide leg needs the right fabric to fall well. Too light and it clings, too heavy and it bunches at the ankle, so fabric and pattern should be chosen together.',
      'Most of these are fleece or terry sweatpants with a relaxed fit and a print, patch or wash on the leg. A few nylon and woven pants use the same wide shape for warmer weather.',
    ],
    choices: [
      { title: 'Leg opening', text: 'Give the hem width in your size chart, not just the word "wide". A few centimeters change how the pants sit on a shoe.' },
      { title: 'Length', text: 'Baggy pants are often worn long and stacked. Decide whether the hem should touch the floor, and check it on a fit model wearing shoes.' },
      { title: 'Leg artwork', text: 'Vertical prints and side panels suit a wide leg because there is space for them. Place the design with the pants worn, since folds hide part of it.' },
    ],
    faq: [
      { question: 'Can I order a matching hoodie?', answer: 'Yes. Send both pieces together so the fabric can be cut from the same dye lot and the artwork can be balanced.' },
      { question: 'Do the pants have pockets and a drawstring?', answer: 'Side pockets and a drawstring waist are common, and both can be changed. List the pocket type and cord finish in your tech pack.' },
      { question: 'What is the minimum order?', answer: 'The minimum is 50 pieces per style and color.' },
    ],
    guides: ['what-to-include-in-a-tech-pack', 'build-a-capsule-from-one-fabric'],
  },
  'nylon-tracksuits': {
    heading: 'Custom Nylon & Windbreaker Tracksuits',
    label: 'Nylon Tracksuits',
    title: 'Custom Nylon & Windbreaker Tracksuits',
    description:
      'Custom nylon tracksuits and windbreaker sets for men with contrast panels, piping and printed logos. Your colors and labels. MOQ 50 pcs per style.',
    intro: [
      'Nylon sets are light, pack small and have the crisp sound and shine of vintage sportswear. They sell in seasons when fleece is too warm.',
      'Color blocking and piping do most of the work here. About half of the styles are plain dyed with contrast panels, and the others add screen-printed logos or racing graphics.',
    ],
    choices: [
      { title: 'Surface', text: 'A crinkled or matte nylon hides creases and looks relaxed. A smooth, shiny one shows color strongly but also shows every fold.' },
      { title: 'Lining', text: 'A mesh lining stops the fabric from sticking to the skin. Leaving it out saves weight and cost, so test both on a sample.' },
      { title: 'Panels and piping', text: 'Every extra panel adds cutting and sewing time. Choose the lines people will see from a distance, and keep the rest simple.' },
    ],
    faq: [
      { question: 'Are these tracksuits waterproof?', answer: 'Do not assume so. Nylon blocks some wind and light rain, but waterproofing needs a coating and sealed seams. Tell us if you need a specific finish.' },
      { question: 'Can I sell the jacket and pants separately?', answer: 'Yes. Give us the quantity and size breakdown for each piece when you ask for a quote.' },
      { question: 'How long does production take?', answer: 'Samples usually take 3-7 days after the details are confirmed. Bulk production takes 18-25 days, and shipping is separate.' },
    ],
    guides: ['build-a-capsule-from-one-fabric', 'how-to-read-a-clothing-factory-quote'],
  },
  'oversized-t-shirts': {
    heading: 'Custom Oversized T-Shirts',
    label: 'Oversized T-Shirts',
    title: 'Custom Oversized T-Shirt Manufacturer - MOQ 50',
    description:
      'Custom oversized and boxy T-shirts for streetwear brands in cotton jersey, waffle knit and mesh. Print, embroidery or wash. MOQ 50 pcs per style.',
    intro: [
      'An oversized tee is a pattern, not a regular tee in a bigger size. The shoulder drops, the sleeve widens and the body gets broader without becoming much longer.',
      'Most styles below are cotton jersey with a screen print. You will also find faded washes, layered sleeves, football-style mesh and a few long sleeves.',
    ],
    choices: [
      { title: 'Oversized or boxy', text: 'Oversized adds room everywhere and drapes past the hip. Boxy is wide but shorter, with a squarer outline that works well with baggy pants.' },
      { title: 'Fabric weight', text: 'A firm, heavier jersey keeps the shape. A light one collapses and looks like the wrong size. Ask for swatches and compare them on the body.' },
      { title: 'Collar', text: 'A wide body needs a solid neck. A thicker, tighter rib stops the collar from stretching and makes the tee look more premium.' },
    ],
    faq: [
      { question: 'How should I build the size chart?', answer: 'Start from a tee you like and measure chest width, body length, shoulder and sleeve. Then we can grade the other sizes from that base.' },
      { question: 'Can I order acid wash oversized tees?', answer: 'Yes. Some styles here already use an acid wash. Approve a light and a dark shade limit, because each piece comes out slightly different.' },
      { question: 'What is the minimum order?', answer: 'The minimum is 50 pieces per style and color, split across your size range.' },
    ],
    guides: ['acid-wash-garment-wash-pigment-dye', 'what-to-include-in-a-tech-pack'],
  },
};
