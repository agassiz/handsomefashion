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
};
