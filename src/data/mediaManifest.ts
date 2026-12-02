import type { DayStay, SightImage } from '../types'

/**
 * Generated content-addressed (/api/images/<sha256>) image references stored in Neon.
 * All image binaries live in the `aurelle_images` table (WebP bytea).
 */
export const MEDIA_SEED_VERSION = 1

export const SEEDED_WARDROBE_IMAGE_BY_FILE: Record<string, string> = {
  "/wardrobe/T22-navy-white-trim-vneck-top.webp": "/api/images/41f6abd036b5cbc50d69a183b3fb07a2664654541b42d088f123a39a4ce5d586",
  "/wardrobe/T23-pink-tiedye-one-shoulder-top.webp": "/api/images/9a5926d0129a65358df5ff918e109af3974f682a70c643705a1602fb04f884fa",
  "/wardrobe/D9-navy-paisley-strapless-maxi-dress.webp": "/api/images/889213ae4aa4d3c58bdd904d1a61be1ff761b4351a98dea2f3e1d6a7c6a5a43a",
  "/wardrobe/T24-navy-striped-polo-top.webp": "/api/images/e4ec71f3c85b47f153fea7bdb1dc3b756683a251501a65e4c0d5dbee09b5d7b7",
  "/wardrobe/P13-light-wash-wide-leg-jeans.webp": "/api/images/48b2d4c019f01af03bd2ccddfe2247706145d01079075cf65f390e9925a5eaff",
  "/wardrobe/SH4-white-canvas-sneakers.webp": "/api/images/9d31ca7107745cdcc8cdc4c635b2ebd937572dbc0b29767504cfa314058f5f11",
  "/wardrobe/T25-red-botanical-peplum-top.webp": "/api/images/0b6999ab385a6533281d85286df43453156018c31fecc71c38b050884d6f18a0",
  "/wardrobe/D10-red-gold-embroidered-anarkali.webp": "/api/images/abeeab6f5f5afb547f3a3fc9c57e4879ba27bfde70decc38091f952093f1075e",
  "/wardrobe/T26-black-floral-puff-sleeve-top.webp": "/api/images/d4ccb6dff09578b3b6ebaabdd1d5f34bccc2e23f6c2c60888c5738d7f2530ff4",
  "/wardrobe/D11-cream-pink-floral-anarkali.webp": "/api/images/a95f89f8e15fda3d79ae02acad4b8bffc29cf9479c6a776da7ef16c2ba67a403",
  "/wardrobe/D12-burgundy-floral-maxi-dress.webp": "/api/images/3cb4268a47c109839bb8ba9dd67e63ae05bd5bf70d9c42dc94354b12535a86eb",
  "/wardrobe/D13-white-blue-floral-puff-dress.webp": "/api/images/908d757452c73412728f8b1b8e28c35c724d18d45cee097f2ed9eb128a321d28",
  "/wardrobe/D14-sage-floral-kurta.webp": "/api/images/f7da7ee416a51b30a360495d27e2e6a13163eef7726c43b06ace09a89e9a9ed8",
  "/wardrobe/D15-black-embroidered-maxi-dress.webp": "/api/images/4d327e84a22e753242475c6dd1c64d6bac01aa36ee2c9353fc65f5b1605060d7",
  "/wardrobe/SH5-pink-strappy-heels.webp": "/api/images/aabe62086c53b4f5de62bc6dc32a84b137f9d8b946078f5fc6241204b6d8dc83",
  "/wardrobe/T38-butter-yellow-emperor-sports-club-sweatshirt.webp": "/api/images/2f158420134a41a9a5ec9854d59339d7c93d0e7e7e0338c6667871f3402e2908",
  "/wardrobe/D24-forest-green-floral-chiffon-midi-dress.webp": "/api/images/b4eefcb1bd468fca6034d006d5a241af21fd0703cc3def8849d77150f391507b",
  "/wardrobe/D25-magenta-gold-embroidered-anarkali.webp": "/api/images/5742660f30f26fd5736e195b0027d08852d0e6976625833f4208cc242ce337d4",
  "/wardrobe/D26-black-crochet-lace-mini-dress.webp": "/api/images/6a4c6f9e1848142500026e1dfc1f48362494267ff9c7f8d068bba9e8cb0f3f4f",
  "/wardrobe/P15-grey-flared-jeans.webp": "/api/images/cc93b0ecee992244d990fe7725778bc4f8a84f353e3ae78da0306966b9197373",
  "/wardrobe/D27-black-floral-mesh-mini-dress.webp": "/api/images/f58e0f2157701e526ef6099acbc480dc07ba7d6706f9c1838b9f92b6a9a2d65d",
  "/wardrobe/D28-black-off-shoulder-striped-mini-dress.webp": "/api/images/f7f263492a13f9eea3df0dde8deb230b8fdb2914e51f8e2da29147226bc3e5a2",
  "/wardrobe/O8-black-tailored-blazer.webp": "/api/images/eae714aac5287a75243419d62476cf56adb0ee8ec9c50488a46f8b0378b2869f",
  "/wardrobe/D29-cream-embroidered-anarkali.webp": "/api/images/0bedf6089d90cf404210d1c2e52da10a1ef21cd099ece98483fcf3cff101042b",
  "/wardrobe/P16-lilac-flared-jeans.webp": "/api/images/3f94157236af867d83318dc3aab942fa0d1e4ba3b40c3c33846e33ceb225a3fd",
  "/wardrobe/P17-olive-pleated-wide-leg-trousers.webp": "/api/images/8ccee6ce4eb40d4e477ca0377559d299796dc91e38314be55bfa360c2ae8aa2a",
  "/wardrobe/D30-green-fit-and-flare-midi-dress.webp": "/api/images/0823795f5768a0fda13fd2da162cb46cf349119c9c5bf01971e8300189f9e76f",
  "/wardrobe/T39-black-lace-trim-bodysuit.webp": "/api/images/f2190bd0d466526fd955591ed9d3962d052d74857ab8df0d5d4400e452f92dd0",
  "/wardrobe/T40-navy-camisole.webp": "/api/images/0aeffa4f6a31853345639060add27e58839e6dcb4bf9ecc97c5e16ecea73ec5a",
  "/wardrobe/T41-black-camisole.webp": "/api/images/20032c9543b1ea95f7b5e0bc6272ddfa7ade3c42198b42125cd3bae2581ce0df",
  "/wardrobe/T42-chocolate-camisole.webp": "/api/images/a548053f5469902f1cb949f633360ba96621361aa66cf31eed551e0a92e7ea64",
  "/wardrobe/T43-champagne-pearl-embellished-blouse.webp": "/api/images/8f81bfe3decb8beaaf52ba071e87127d38384f1ff05965ebbe32eaafd00c86fd",
  "/wardrobe/T44-white-camisole.webp": "/api/images/2c5d030fffb3b9f800ae6f4a37b984a212f0a85db252a39a792160694a58ce7c",
  "/wardrobe/P18-white-linen-wide-leg-trousers.webp": "/api/images/400e93d3a2b897dd8d1571edf4f532ba682627bedb1330e0871b1bc395634697",
  "/wardrobe/P19-cocoa-wide-leg-trousers.webp": "/api/images/47eaf6b82c90496a0d3d9705edda280ff27a38d3e816c854372daea20422d46c",
  "/wardrobe/P20-black-flared-leggings.webp": "/api/images/4cc88d47d4b06326980b0b1845bdaed07ac0c3391b4b2ff63c1f53a62d1799a3",
  "/wardrobe/SK11-grey-mini-skirt.webp": "/api/images/406c36d2f73cfd533abb78dfeeca83043f578b1dd3281d4e3b8537f09c0066e3",
  "/wardrobe/SK12-navy-pinstripe-mini-skirt.webp": "/api/images/cc217b51bd9794b3ffe06aeb4aeddb41a4eb8648eeebe8c5b8e5406eb7b9461f",
  "/wardrobe/D31-powder-blue-embroidered-saree.webp": "/api/images/a50001a5bb0bded2dc6c930408c0164de4822987303a7f292e061bbd9b5ca03c",
  "/wardrobe/D32-mauve-gold-embroidered-sharara-set.webp": "/api/images/7fde550520ff90b46b21d47cc1e3e49b5861abd3dd385b95c154e0c36a9c55ff",
  "/wardrobe/D33-purple-gold-embroidered-sharara-set.webp": "/api/images/86755f9c081160900a3f300a60f4595181c3d8234dfc82775ed7ca2032067eeb",
  "/wardrobe/A13-burgundy-shoulder-bag.webp": "/api/images/ee8060c7932606904b9483f57a235f8b7b38a7f944bdf5672424e19fad4b7b75",
  "/wardrobe/A2-gold-chain-necklace.webp": "/api/images/7e90bccb7fa10c368bb344dcc2a990c27ae99e6c0fe2654f1f4dd42e25c74e09",
  "/wardrobe/A3-pearl-chain-necklace.webp": "/api/images/346a71516ed817077ed19a160d23180c122f40ac2968f644e558ff324ac5e2a7",
  "/wardrobe/A4-rose-gold-heart-necklace.webp": "/api/images/4be153ec489b217efe4179a0de7e62a702cd22f2a66543f4ec6601d282ea9dd4",
  "/wardrobe/A5-gold-star-necklace.webp": "/api/images/de80fa88e070ab468790867e097797a27f37c36ddfdf87a4f4b40b7c91e01b04",
  "/wardrobe/A6-silver-watch.webp": "/api/images/64eaff27145b29b849e75303559e02f0cc83f908b1a4fa7cd14d9f207cb63661",
  "/wardrobe/A7-gold-heart-pendant-necklace.webp": "/api/images/fce373b38f99a65590198fecfa27e169316f00a0191c175e401a521aaf09cd05",
  "/wardrobe/A8-gold-beaded-necklace.webp": "/api/images/f2fc3b3b9b30b4e1f661bbac2791a49a1bac173c77125c8f9f208e2745a1c13e",
  "/wardrobe/A9-gold-butterfly-necklace.webp": "/api/images/56078a748af5f4e3a1c4d6e995b9360fc859b0e8a800f4e7c20ce34f009ffd4c",
  "/wardrobe/A10-rose-gold-watch.webp": "/api/images/c7893cbdbfdcb8cc51e8a9441b00ba0e1369aea3c5fb3aed3852bd46d0720671",
  "/wardrobe/A11-black-sunglasses.webp": "/api/images/bf92323771b3e1d97167b1c7430e0aafec44991b63b6ac944c59a0e392057229",
  "/wardrobe/A12-brown-shoulder-bag.webp": "/api/images/481ca91bdcbb2c1f5dd17233895c9b93f3664e44c789b938f738dcb6afeae19a",
  "/wardrobe/T9-green-floral-shirt.webp": "/api/images/f5891166965002478455a14605eb98a473b26ef6fc91f7be6cb40d70e311aac3",
  "/wardrobe/T10-black-oversized-shirt.webp": "/api/images/53961aca2b48faf72fe83a0642c00533291d1d4d717fb026174c2c64082b5c63",
  "/wardrobe/T11-black-v-neck-tee.webp": "/api/images/4d3f19a74a47f284c314d0b9ae5c14f9e7eb4687d53993434bbdee10f7763045",
  "/wardrobe/T12-red-textured-tee.webp": "/api/images/8278481dfdc5580aa34d7fc62232e0e254d161a7446ab902dbed78e7b15f657d",
  "/wardrobe/T13-coral-floral-puff-top.webp": "/api/images/2a4449a818483a4775c14acee2128a56a37e82ec81650dde6c6dc315b3f26ddd",
  "/wardrobe/T15-magenta-floral-crop-top.webp": "/api/images/8cf02682fe4a1dfbd253a488ed5f4d2d5cc9004aaeabb2289a140636446cadae",
  "/wardrobe/T16-blue-tie-dye-tee.webp": "/api/images/beb8fcb3aa64f107381876982309a43f0a0060686e28ccbafd84e34c71021346",
  "/wardrobe/T17-black-graphic-tee.webp": "/api/images/f1afd8dc478e1bc14ee90060e81180323fe0bbcbbd5ecfd83247133cee83dc5d",
  "/wardrobe/T18-paisley-crop-top.webp": "/api/images/e12df34dd8fcca08a39ba0e2028240c3e4df08d2027c8aac2c33e49b0f057136",
  "/wardrobe/T19-red-california-tee.webp": "/api/images/a4650d130151e7100d240989088959d8d515b8db5a85a3e184bb681b9f073e4c",
  "/wardrobe/T20-red-gingham-tie-top.webp": "/api/images/b02839a7ffe50fd6fb8d2f2e5825a01998d3a9554cd5051e684a89d597aa13a2",
  "/wardrobe/T21-navy-gingham-polo.webp": "/api/images/f74112ab957068cbc4e6b3985719a33544585e6b8a8eaff8f225d76862c2f8c3",
  "/wardrobe/K5-chevron-knit-vest.webp": "/api/images/ce26fa8448e9795b47f790a8cfdb4003960b019ffc0fd370d5e7d41f45410226",
  "/wardrobe/SK7-black-rose-mini-skirt.webp": "/api/images/03b6d4562450abfd95b7d9ce093bd240445bf63d2234b1e837c783506e82003d",
  "/wardrobe/P6-medium-wash-straight-jeans.webp": "/api/images/a6eaf174d78abeae54cd61598736a4e4c81b22add85b0ff3b218ac0308db571b",
  "/wardrobe/P7-blue-wide-leg-jeans.webp": "/api/images/62cab204fe292dbfa55dffdb9a40702ec63afd86c4b9872f912a8ba559c341d1",
  "/wardrobe/P8-black-leggings.webp": "/api/images/2a9b62985c19a84dc8b6545df5aa1fd222d1e4d70c9e974592d21c0c87894a63",
  "/wardrobe/P9-flared-blue-jeans.webp": "/api/images/32dc68df4f8f5af75b3374bff867cb3e2e107ed77884a6e38a3f3bb0c3f906c1",
  "/wardrobe/P10-distressed-flared-jeans.webp": "/api/images/45aa5801145b8737afb903a182429614df39fa8875e57f6d59e1aba702c94003",
  "/wardrobe/P12-cream-wide-leg-trousers.webp": "/api/images/b128b2455cf11cb12d540b97a8f49ae91105d8d1cc436b5cc2851e15475888c3",
  "/wardrobe/D6-green-embroidered-anarkali.webp": "/api/images/17ffb0e8c181c252c7b066ae57d0c7427c179621e8cc86b758d4312259c6a9b3",
  "/wardrobe/D7-blue-anarkali-dupatta.webp": "/api/images/cd976b6135194e9378466538defd681d1f4be58bb06eea6bfec7af5ccd469d16",
  "/wardrobe/D8-printed-maxi-dress.webp": "/api/images/adf6392a19584fe3eb9cc4c5688770441b5deb3453676f3ea697d944c57d9648",
  "/wardrobe/O7-light-wash-denim-jacket.webp": "/api/images/3a0005406f5c6935ce5bb73a37deb7440af9422f68210662ccf66b4a4304bd30",
  "/wardrobe/SH3-black-high-top-sneakers.webp": "/api/images/49a012248f04778aa963f514f39cfa8f10c4c7af933ab3015364f7219ad3293e",
  "/wardrobe/T2-black-sheer-star-blouse.webp": "/api/images/fed7de157132fb53a863f4a86db6d2f81074a058ed1a35037c07818b50a9900c",
  "/wardrobe/P1-black-wide-leg-trousers.webp": "/api/images/f9ae4179d0f7ff2879c8a0b9d4761bc82dc0a79162745fc9877b50b35848489d",
  "/wardrobe/T4-black-lace-corset-top.webp": "/api/images/2c79526bd88e6346ae5f73a99f97e3a43462c9d5c85c776566eee97b4527b0d6",
  "/wardrobe/SK2-black-a-line-mini-skirt.webp": "/api/images/b2895ed3276f5e4921ace0aeaf2c7caee46d5ffe357ca85401381fb7d7bc2901",
  "/wardrobe/SK3-white-tiered-maxi-skirt.webp": "/api/images/04746121a52ab0259064d61e40c7058ee0df5456d33cf9c4e88872601e4dcb31",
  "/wardrobe/O4-black-leather-double-breasted-jacket.webp": "/api/images/d18fafa607d618c1e510ee913a0bbd7b834b8515a1d4a4fc3ebfe30af4a11934",
  "/wardrobe/T6-ivory-lace-puff-blouse.webp": "/api/images/a702edd3832eca430100b71a0f9f5a5e894b66558f472b7aea046f8852125a81",
  "/wardrobe/T7-burgundy-sweatshirt.webp": "/api/images/74c71fdedfed487dd617b640087d53cec164bec9361b8ac9dfc7e250b4660c5b",
  "/wardrobe/P2-light-wash-jeans.webp": "/api/images/ab6a31abb81964a86b80d36865c0cf51ca4d4c345c32c17e8827889ac7bacf0c",
  "/wardrobe/P3-black-cargo-pants.webp": "/api/images/c8d5bdacaf8f3e01daf7a0efadfee421d90278fd559497d632f6c68ce739cb92",
  "/wardrobe/SH1-white-sage-sneakers.webp": "/api/images/28dd4f2b1d6e8427bde4abcbba76c44afd6e37104a4029dd2556d8d0b0d8129f",
  "/wardrobe/SK4-navy-mini-skirt.webp": "/api/images/591471e5326bed46f9d9155408fef2d9644ffacc31c9b60249739ac4f7c53a41",
  "/wardrobe/K2-retro-striped-sweater.webp": "/api/images/47aabcb03060e3e9ac16424b37d8f303d07796287bac424fe074f089df3c45b6",
  "/wardrobe/SK5-black-pleated-midi-skirt.webp": "/api/images/831ecb6061e9a31dfcf218fb8db0a004aabac09abbd8a884303b774630484367",
  "/wardrobe/T8-black-white-striped-tee.webp": "/api/images/7c65856b96b130007e21e4b90d91a198f0c03556f45e05dea7391f10f2b13142",
  "/wardrobe/SK6-pink-houndstooth-skirt.webp": "/api/images/065c869a2f9b2646d312726c15a8f36d065b0a59ac8cea4518cfd3fe562b6460",
  "/wardrobe/SH2-black-canvas-sneakers.webp": "/api/images/c4a8a5a30f254a2c8aec5186f82773a0c53136b1ca7efb1b9ffc0d762a5b803e",
  "/wardrobe/D2-magenta-floral-coord.webp": "/api/images/f99fe5f3cfb6c8c75ca6fe9fc2585a5364b5834a7c959cf4caf0881902795595",
  "/wardrobe/K3-lilac-pointelle-knit.webp": "/api/images/f97866fb687d59c52da3b16aa411b61b79a7fe9428f826f0bbed11ab79770383",
  "/wardrobe/K4-heart-patchwork-cardigan.webp": "/api/images/91e30a2168a7311c937b3b6070a5ca85ac77062271b5ac7a2d229bcc11b60195",
  "/wardrobe/P5-magenta-floral-pants.webp": "/api/images/c7a069ac556509360002a96d923bc1a5e0f27b3491c67210a945aca3902d0745",
  "/wardrobe/O5-navy-xxiv-varsity-bomber.webp": "/api/images/be4f93c40c815fbb0100f0bba7be072278a43aa1044527872d862176ce81514a",
  "/wardrobe/D3-white-floral-midi-dress.webp": "/api/images/39de9f422d61150dc1fd12eb0430b96b4e9bd1a64464bf9daea603dd9acef322",
  "/wardrobe/O6-black-puffer-jacket.webp": "/api/images/2bd9a3e89fd53ac2932e8de5774f5ab8771832ad9f4624deb37763c3022afec8",
  "/wardrobe/D4-burgundy-maxi-dress.webp": "/api/images/1bb197da889b148ea4d9b36276ca447cac880871baa84c971ee57788700671c3",
  "/wardrobe/D5-blue-satin-midi-dress.webp": "/api/images/2cad64e45fbfea97284d026667dd22b7412f5e45c91a44835637dc6ab9e95462",
  "/wardrobe/A1-ivory-fur-stole.webp": "/api/images/00220035bb1f1bcf9c23434515415fb8b0afbe7b02e3ca770b6399883b2d5857",
  "/wardrobe/SK1-black-mermaid-skirt.webp": "/api/images/5976946374597228473c1ec16ebda7f9ffa599aa0aa00e1ac9c663f92d1bfd4f",
  "/wardrobe/D1-black-pleated-slip-dress.webp": "/api/images/a5e6bd3a6f271b7516d8bb2232663029e24903ebe3476a71786b620f0f070298",
  "/wardrobe/T1-lemon-graphic-sweatshirt.webp": "/api/images/6a1fd9b1578a8f05231c3d42e04593342bae5a7881828a47a0df7322f0d1e7c4",
  "/wardrobe/O1-black-leather-biker-jacket.webp": "/api/images/53398e1ea7287d72a501324bafe3f981d6f6406cdd2b96d446d1cb4aef9c84d8",
  "/wardrobe/O2-oat-longline-coat.webp": "/api/images/c7a056b2c12b575d6b803a3a56fe7765d113f6af68ba7c66ef7dbad2774f6e6c",
  "/wardrobe/K1-navy-teddy-bear-sweater.webp": "/api/images/f7961ffeda7eb643e83d95c818eb85993186c7209835f626ddc662e11218582d",
  "/wardrobe/O3-navy-varsity-bomber.webp": "/api/images/3f50dfd57878eb26ff8f34fb24504915578e376ad98551a087ba93257ae84417"
}

export const SEEDED_WARDROBE_IMAGE_SET = new Set<string>(Object.values(SEEDED_WARDROBE_IMAGE_BY_FILE))

export const SEEDED_MATERIAL_IMAGES: Record<string, { image: string; thumb: string }> = {
  "cotton": {
    "image": "/api/images/c14ec602cc0eff8e70d99168be0894d8147c685dd374b30dd5f945bb964d600c",
    "thumb": "/api/images/2cf8be7144b2a93d944fa6ccadec8d599831b75c0d1570fe9b192a35e88bb127"
  },
  "linen": {
    "image": "/api/images/d4cbe3bacae168663817a9e2574626aea88b0fb42d25c7a2090ab1878729adb2",
    "thumb": "/api/images/8ecafb46365f639d717ee4ec0d6b865b085e9e4f95ffc69fa9151b1720124406"
  },
  "silk": {
    "image": "/api/images/5a50adee86a67ff0c18246f161d2b37ce9f19620597dcef05700aa69055b8986",
    "thumb": "/api/images/057a07b67d3bbc5b6861d0f734f40aded31784e0a2903b91ccf7f5fd6ad35e15"
  },
  "satin": {
    "image": "/api/images/b51e279d7acb910e06949cf303be3b59bea5c63ea766b190a68260c4710c16e3",
    "thumb": "/api/images/42a4f93388e8ded55458c6e2f5bfdcb340598e85b11bcf37054bdb5a57307d8b"
  },
  "chiffon": {
    "image": "/api/images/e3664265a7455a430d63c23b62784d54e4e7d23bd4b94ea3eec4c699c84f2a71",
    "thumb": "/api/images/3861c6b6ebedd2f66482ab0a67ef52e476ccdc3e20bb7f3cbfd56e8bf0f0be67"
  },
  "georgette": {
    "image": "/api/images/9d836cb9c5eea4702b424743c982898ec2382d002f5bd2fa646a7208728ccb5b",
    "thumb": "/api/images/0606087e78d0b4af9410cbcbc1910e7126d8f2d8797c830f2780c1cbae4e32e7"
  },
  "denim": {
    "image": "/api/images/2e7aabf745c7fceef6198f42e6b95a5de82d6de9e26eae683fc5f53066249524",
    "thumb": "/api/images/fe0e4d480dab2d81f18295b9f5c1ccd65d428ccfc75aa7f806deeb2a82c7b3c6"
  },
  "wool": {
    "image": "/api/images/6b5fd646528d8501fc348d59873b002278f53f52a17e12e4cbbf3b47cd14abaa",
    "thumb": "/api/images/633a46ee7370e9e7aa6f4827f5909504165a31f7212061720cd79613a5bbb677"
  },
  "knit": {
    "image": "/api/images/a3124b8a55d825347ae849eaad7eb1706b894117f6153d4ed11743ecf37b2694",
    "thumb": "/api/images/98977b9b9cdeb308636857bb29ed13c64697fda584e3188285cf709e4e0fd8fe"
  },
  "polyester": {
    "image": "/api/images/e24ef2e0737ba57273dac842a5b17d99a90c6e467365045132fe06dadaa459d9",
    "thumb": "/api/images/12945fc301cc03d3019f4e2c913e3e1e80d7ed2ea0071c3dd6d03b0bf25700ab"
  },
  "rayon-viscose": {
    "image": "/api/images/b1709dfffd681a84983a38b593b0c34a749a5d360c75736bf73a94b1127c294c",
    "thumb": "/api/images/01224b7d284469400ce340c724c394da915e5522b25e880b62caee8748456d40"
  },
  "velvet": {
    "image": "/api/images/3732a52048e8d4403de6a92a48c3b1c5d2d566edd8294e7e04005cccf625278b",
    "thumb": "/api/images/e1765afc1ecc75784972dc9f5a517be242e389ed5c17b82f2b151253da250299"
  },
  "leather": {
    "image": "/api/images/4215b0817e2c13cc26be2a563a350dd5e30912561b7d1afe200ccc3702d4f71d",
    "thumb": "/api/images/8ade29f8574e7d4d655ea9c0dbb4293faaa18f228bf22c6febdd753c6cb94520"
  },
  "lace": {
    "image": "/api/images/fdc8d96f7c9c7554fbcc33efaf71c8ba8df3e87e3eeafcaf10f2c657844cf077",
    "thumb": "/api/images/700f47cd2ca90ff4d0ebaa174af9cfcecdbc1a4b44a25a466a7e74a24aac9438"
  },
  "crepe": {
    "image": "/api/images/656efaa5efb26dc967a2ebe4a4619451d77cbc9d723d22aac6e9488fd9559d27",
    "thumb": "/api/images/b2a1c5d0e7560e4ae706dd5fa8f31f9f59aea4c6d90837c058ee377eb2a26fd2"
  },
  "organza": {
    "image": "/api/images/4f150124457a68759f0b7804fbf7c227f8a926bbfb70d477ea2e35028e534fe9",
    "thumb": "/api/images/2ab801646c0876502cb3149d933caee6c254e553962ae6b8d5f0d82dfe1ba3d0"
  },
  "net-mesh": {
    "image": "/api/images/ad22767372c51e636171d3aae4ab798e86f17456bdc23ba07d4bda8d1f785790",
    "thumb": "/api/images/88af910b8cf20af07680f0e9078fa8c38d74f125684c483b21a31774b4487e61"
  },
  "canvas": {
    "image": "/api/images/7b5d87981f939fca8d9484e35178c26f5160ab5a2c538180d7ef179c5d05e3a0",
    "thumb": "/api/images/3e04da4c5cecbcceb98e3d36e9da0aac72db9e17fe7b5b05dd749988596bf4d6"
  },
  "corduroy": {
    "image": "/api/images/b79ffbb55b94b63aa996eac3ca08f49a68687d6255abdd648d836ca6bb066786",
    "thumb": "/api/images/4044a624308f533ee17e29e6d0220bed2e991daac62782a57509585ad0634cf5"
  },
  "tweed": {
    "image": "/api/images/3da28e58e5681dac158c711dc5199784320eddeddb3451c16e6c5adb1863852a",
    "thumb": "/api/images/efb3e16c89b7bff1595a31ee4f21aebc1d15296bff3e56a625ae3ea71ac9f251"
  },
  "cashmere": {
    "image": "/api/images/09d65924c18a653ca0b6ca119607a061d5504c989d6672bca34efad9b5bb74bd",
    "thumb": "/api/images/fcc342063ce13732cd02ca5b8d8baa022cf583d4691cb1898b01f7e10a9f8d11"
  },
  "crochet": {
    "image": "/api/images/f7ec3967420de327818d84d3a1cfc15c1aa742282c9b9e46f5c29480f0b37107",
    "thumb": "/api/images/69b7a778695308830a440ec4e13e8eac290a829e788f1e2b40c869178d2db663"
  },
  "fleece": {
    "image": "/api/images/4933200730df17c7948f6cabef96b63768a1d48f06fdffad4ab0b7e86f609ba9",
    "thumb": "/api/images/2b6fd5dccf0d9d18c733f3c05da2bf078c90e44303c51d062b5ed4476674ec24"
  },
  "nylon": {
    "image": "/api/images/4424f0483091b0d03ecd53dd2bb1c7612b2e9f40dd369abb6e54d185c59e1dea",
    "thumb": "/api/images/766cbff4332b76ec8cde194fdc23351121f763c7efd556c216a0220f92e02902"
  },
  "modal-lyocell": {
    "image": "/api/images/e4700aad61e9a001533c714a63adecc04b6f5babacd13d1a34d59e8e486e616a",
    "thumb": "/api/images/c1e2b8c79d706f899c1e8bc637fbded94c337e8269eeb0c37755866d613e0784"
  },
  "elastane-spandex": {
    "image": "/api/images/73039f79b1342802afecd26763a33671a69947aeb7870e32f40a4f2831ec2bd7",
    "thumb": "/api/images/ea77eb878998424d0431990437a9c9e7c0ebec25b99072d2b737a63fc6f56331"
  },
  "acrylic": {
    "image": "/api/images/159ef19e5564c6f21f1b1cfcddc9ccab44deb6fa32f411aaca338421e48d5240",
    "thumb": "/api/images/9bd04ab0e3cafeccd69b697af7f0b0dfa9752373d81d1114665220e33d58ad00"
  },
  "faux-leather": {
    "image": "/api/images/ef0e6ab57dd533dec1320b3b25a097987427b9acbbfb4d0472ac0685aa6e10f5",
    "thumb": "/api/images/f9f3dc7d0dd3e2d70d0da118fc603af5118af31de57ce30b7c985255732ba0df"
  },
  "suede": {
    "image": "/api/images/9838c882db1029d17725f31484f799a0186cada6788111cb5de7b5d80fbae6ff",
    "thumb": "/api/images/6c9b2da1c85d6a4c68455ac197264221db561022b6bfc14d0ac3e1dee4433c62"
  },
  "faux-fur": {
    "image": "/api/images/e501bb9cd6073a279fba10d0441299ae1aa3f97c84563b3b5547a1ae6f6decd9",
    "thumb": "/api/images/330b7e78d9a4736c4def6b141c34e166b668ac241fd7c981848ce142fb60eba0"
  }
}

export const SEEDED_SIGHT_IMAGES: Record<string, SightImage[]> = {
  "Kumaon foothills": [
    {
      "src": "/api/images/33971db1b0b9c24495e491fdd22b7cfe0877536f3760fad5b1e77eca9cd82a80",
      "page": "https://commons.wikimedia.org/wiki/File:Kathgodam_railway_station_entrance_at_dusk.jpg",
      "title": "Kathgodam railway station entrance at dusk.jpg",
      "credit": "BlueSkyWalker - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/085169b512a952dcedc41c62dcf654fdf1f6c68bd8de8eb69ffb567df2ba43dd",
      "page": "https://commons.wikimedia.org/wiki/File:Kathgodam_Rail_station.JPG",
      "title": "Kathgodam Rail station.JPG",
      "credit": "Jayanta - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/c11f48daa13e5050cd47dcda53e6293dcc6e89b77b8d7bd93048ae4f249f1e09",
      "page": "https://commons.wikimedia.org/wiki/File:Haldwani-Kathgodam.jpg",
      "title": "Haldwani-Kathgodam.jpg",
      "credit": "Raja Harjai - CC BY-SA 2.0"
    },
    {
      "src": "/api/images/c95bc3a7ae28f555037831f1c35630ea645293ec7da4c1f21bd1c1f2ffe3446b",
      "page": "https://commons.wikimedia.org/wiki/File:Kathgodam_Railway_Station,_Uttarakhand,_India.jpg",
      "title": "Kathgodam Railway Station, Uttarakhand, India.jpg",
      "credit": "Ravi Dwivedi - CC BY-SA 4.0"
    }
  ],
  "Almora ridge": [
    {
      "src": "/api/images/22f404daf1be5702103f1196b8f41fa3b6fcd3922eaacc75f5b4d98f6680ac38",
      "page": "https://commons.wikimedia.org/wiki/File:1_Almora_Uttarakhand_India.jpg",
      "title": "1 Almora Uttarakhand India.jpg",
      "credit": "Travelling Slacker from Mumbai, India - CC BY 2.0"
    },
    {
      "src": "/api/images/bcc6f46fdeac2ac1b308d81ae01d1948a5141696aa84b5ab70f4d5a540ea5824",
      "page": "https://commons.wikimedia.org/wiki/File:Almoda.jpg",
      "title": "Almoda.jpg",
      "credit": "Phadke09 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/a93b5f3c8a49cf9f3b91624601daff180244edb4ab8bb6028b9afe79c54b03af",
      "page": "https://commons.wikimedia.org/wiki/File:Almora_Sunset_Skyline.jpg",
      "title": "Almora Sunset Skyline.jpg",
      "credit": "ArmouredCyborg - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/10607a7e1c22cad45d5513b42ed400a6ddc033d7ab97a60e7256de46d8b365b4",
      "page": "https://commons.wikimedia.org/wiki/File:Almora,_Uttarakhand.jpg",
      "title": "Almora, Uttarakhand.jpg",
      "credit": "Sachinbauriyan - CC BY-SA 4.0"
    }
  ],
  "Bright End Corner": [
    {
      "src": "/api/images/b0a1eac10bc04892b3d83ea8d55bfac82abee52686f8ec11ea13e527e035fb49",
      "page": "",
      "title": "",
      "credit": ""
    },
    {
      "src": "/api/images/0d93653386b91c2ef95a1ac1e17aecbd9d5d14acf76d6ce740cda49e10eafafb",
      "page": "https://commons.wikimedia.org/wiki/File:Pabhya_Village_Almora_Village_View.jpg",
      "title": "Pabhya Village Almora Village View.jpg",
      "credit": "JesusisGreat7 - CC0"
    },
    {
      "src": "/api/images/21a0389658c1f7922681e89ad348d3870a0a505b0331e9f9d8f8a144e119f3c6",
      "page": "https://commons.wikimedia.org/wiki/File:Almora_India.JPG",
      "title": "Almora India.JPG",
      "credit": "Thetomcruise (talk) - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/a801b3047bca951d2856e5b32e9496632f2f8ef91c057d0f0f976a9a8085df51",
      "page": "https://commons.wikimedia.org/wiki/File:Kosi_Bazaar_in_Almora_India.jpg",
      "title": "Kosi Bazaar in Almora India.jpg",
      "credit": "Daniel Romanson - CC0"
    }
  ],
  "Chitai Golu Devta Temple": [
    {
      "src": "/api/images/0e956c619d7ffce058597b9b90031087612cc5e03c466763de9bc9d5a6220e67",
      "page": "https://commons.wikimedia.org/wiki/File:Entrance_of_Chitai_Golu_Devta_Temple.jpg",
      "title": "Entrance of Chitai Golu Devta Temple.jpg",
      "credit": "Kanishkapant98 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/c9d0e7b7847b7f1b6ef2f3455355b5f81e5eb68cd83529e818a3138ae7477f70",
      "page": "https://commons.wikimedia.org/wiki/File:Chitai_Danagolu_devta,Almora.jpg",
      "title": "Chitai Danagolu devta,Almora.jpg",
      "credit": "MEGHNA BISHT - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/87934f0e453489dacf77d7be3dfe2cbd25a0734ba9e03416f96ac11f77210573",
      "page": "https://commons.wikimedia.org/wiki/File:Golu_devta_temple_IMG_2025_05_17_18_42_08.jpg",
      "title": "Golu devta temple IMG 2025 05 17 18 42 08.jpg",
      "credit": "Pushkar2016 - CC0"
    },
    {
      "src": "/api/images/ef5c866fcde1985b86e7b998bee6e3f0ed60fcdafca3a5abfca41fa71e2260e6",
      "page": "https://commons.wikimedia.org/wiki/File:Golu_Devta-1-.jpg",
      "title": "Golu Devta-1-.jpg",
      "credit": "Himanshu Bhaisora Almora - CC BY-SA 4.0"
    }
  ],
  "Jageshwar Dham": [
    {
      "src": "/api/images/7d822de620810bb19a461bc886422942beaacc05698b7c839bc0ba3361b2af74",
      "page": "https://commons.wikimedia.org/wiki/File:Jageshwar_Dham_Temple,_Almora_56.jpg",
      "title": "Jageshwar Dham Temple, Almora 56.jpg",
      "credit": "FarEnd2018 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/4238fa48d1b5c763e81f812cb963fde4f74967d9fc9ca6970f01425c38ed1238",
      "page": "https://commons.wikimedia.org/wiki/File:Jageshwar_Dham_Temple,_Almora_40.jpg",
      "title": "Jageshwar Dham Temple, Almora 40.jpg",
      "credit": "FarEnd2018 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/b3ec4c6cf81760f92497223fb18d99ec9aacafa926924b580c5651189549f601",
      "page": "https://commons.wikimedia.org/wiki/File:Jageshwar_Dham_Temple,_Almora_06.jpg",
      "title": "Jageshwar Dham Temple, Almora 06.jpg",
      "credit": "FarEnd2018 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/c28b4dbcee6e75b0088e467e46671022b75d8560fbd5722f30a19fd3d2168740",
      "page": "https://commons.wikimedia.org/wiki/File:Jageshwar_Dham_Temple,_Almora_41.jpg",
      "title": "Jageshwar Dham Temple, Almora 41.jpg",
      "credit": "FarEnd2018 - CC BY-SA 4.0"
    }
  ],
  "Kausani & Nanda Devi view": [
    {
      "src": "/api/images/b79fa70c71334db5e4269e73c25cfc5790467822a66f44ebbede7f71604cddb0",
      "page": "https://commons.wikimedia.org/wiki/File:Sunset_at_Kausani.JPG",
      "title": "Sunset at Kausani.JPG",
      "credit": "Anshumandatta at English Wikipedia - CC BY 2.5"
    },
    {
      "src": "/api/images/2c0440998fed192433255d3bfbcdba95f8020a4438da6f30bcc070590b7f149e",
      "page": "https://commons.wikimedia.org/wiki/File:Sunrise_from_Kausani,_Almora,_Uttarakhand,_India.jpg",
      "title": "Sunrise from Kausani, Almora, Uttarakhand, India.jpg",
      "credit": "Abhijit Kar Gupta from Kolkata, India - CC BY 2.0"
    },
    {
      "src": "/api/images/72682950e80d5c059326da56539f49faeb3b565d19d89af07d2e1fd037d7183a",
      "page": "https://commons.wikimedia.org/wiki/File:Kausani_-_(Switzerland_of_India).jpg",
      "title": "Kausani - (Switzerland of India).jpg",
      "credit": "Nomratasaha - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/017c920e80265e422c11bb00f7f31074c7fe7e189c880645b0945ffda73a3ef9",
      "page": "https://commons.wikimedia.org/wiki/File:Sunrise_from_Kausani_I_(14369086806).jpg",
      "title": "Sunrise from Kausani I (14369086806).jpg",
      "credit": "Abhijit Kar Gupta from Kolkata, India - CC BY 2.0"
    }
  ],
  "Bhimtal Lake & island": [
    {
      "src": "/api/images/19960fca0876ff47d6af983e311b8b0a26a5e3d0ea88072e07d0bb35bc532e97",
      "page": "https://commons.wikimedia.org/wiki/File:Panoramic_view_of_Bhimtal_lake_from_Aquarium_Island_Cafe_by_The_Lake_Hill.jpg",
      "title": "Panoramic view of Bhimtal lake from Aquarium Island Cafe by The Lake Hill.jpg",
      "credit": "Subhrajyoti07 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/89a47ba5cd40ce7d7da36475656da98b0e4de5a8516b78ef0f54ccd0c44e85c1",
      "page": "https://commons.wikimedia.org/wiki/File:View_of_the_hill_across_the_Bhimtal_lake.jpg",
      "title": "View of the hill across the Bhimtal lake.jpg",
      "credit": "Subhrajyoti07 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/d3140c648a2d536de837170eb0d04d40e65dc9e39347343eec874412dd4ef09a",
      "page": "https://commons.wikimedia.org/wiki/File:Scene_of_bhimtal_lake_situated_in_Nainital.jpg",
      "title": "Scene of bhimtal lake situated in Nainital.jpg",
      "credit": "Satyam Mishra - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/2bad39d210677ee7a85900837f180c7bed952ec1428ce2f8f31cf77eeba53b12",
      "page": "https://commons.wikimedia.org/wiki/File:Bhimtal_lake_during_winter.jpg",
      "title": "Bhimtal lake during winter.jpg",
      "credit": "Inder S Kharayat - CC BY-SA 3.0"
    }
  ],
  "Sattal": [
    {
      "src": "/api/images/f73beec99c08970c3af34456a7b658f1b3be41a49648cccae7d3f4893cee294a",
      "page": "https://commons.wikimedia.org/wiki/File:Sattal_lake.jpg",
      "title": "Sattal lake.jpg",
      "credit": "raj - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/92db7ddedd917e64f8366c57a0cfc32782b9bc3b3e9ada198a0bd5536cc27fb1",
      "page": "https://commons.wikimedia.org/wiki/File:SatTal.jpg",
      "title": "SatTal.jpg",
      "credit": "Vipinvasudeva - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/6d70fc0bcabf432b55fd4ab650fe80c093dc5d3ac3967fe48d3c3d5616839caf",
      "page": "https://commons.wikimedia.org/wiki/File:Birdlife_at_sattal_lake.jpg",
      "title": "Birdlife at sattal lake.jpg",
      "credit": "Wikinivii - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/000956292c411a9e52c5b44f58d63fecc90fa8422c4a5e27908fa5a03809ff10",
      "page": "https://commons.wikimedia.org/wiki/File:Sattal_P_20170408_094601.jpg",
      "title": "Sattal P 20170408 094601.jpg",
      "credit": "Sumita Roy Dutta - CC BY-SA 4.0"
    }
  ],
  "Naukuchiatal": [
    {
      "src": "/api/images/20be1d9cb85816d18bcda411c0734158c063f29ba362f060bf2f50b7ee6955fd",
      "page": "https://commons.wikimedia.org/wiki/File:Naukuchiatal_Lake.jpg",
      "title": "Naukuchiatal Lake.jpg",
      "credit": "Alphahansraj - CC BY 3.0"
    },
    {
      "src": "/api/images/8e0af47a74cd6ba20c347f506ea8b54eeef783005985b262780e817ef0572a7d",
      "page": "https://commons.wikimedia.org/wiki/File:Kayaking_in_Naukuchiatal_Lake.jpg",
      "title": "Kayaking in Naukuchiatal Lake.jpg",
      "credit": "Shadabferoz - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/bd22d53485737004c597be3a64f93f883dc0d2d117bc032cab11d79a6943ea69",
      "page": "https://commons.wikimedia.org/wiki/File:Naukuchiatal,Uttarakhand.jpg",
      "title": "Naukuchiatal,Uttarakhand.jpg",
      "credit": "SHUVADIP - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/6aca07da21129ce905ba484320d3e64a349c4dcba5f9616bc53eed249f30a2ad",
      "page": "https://commons.wikimedia.org/wiki/File:Naukuchiatal-Shikara.JPG",
      "title": "Naukuchiatal-Shikara.JPG",
      "credit": "Manoj Khurana - CC BY-SA 3.0"
    }
  ],
  "Corbett Falls": [
    {
      "src": "/api/images/add5ad83a504c93d46f997acf0f25126087d0052dc82a38de445c3d93f2d4a1d",
      "page": "https://commons.wikimedia.org/wiki/File:Corbett_Falls_(20266461970).jpg",
      "title": "Corbett Falls (20266461970).jpg",
      "credit": "Srikaanth Sekar from Chennai, India - CC BY-SA 2.0"
    },
    {
      "src": "/api/images/f540d24dd897ef7b616d4f6984c56cde303a8e085768100475f0a6ed699643f3",
      "page": "https://commons.wikimedia.org/wiki/File:Corbett_Falls,_Uttarakhand_2.jpg",
      "title": "Corbett Falls, Uttarakhand 2.jpg",
      "credit": "SHUVADIP - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/73e1f7cf17868b91fa17395d7f033d246ad48f40e0194a5b999ba75e9d758fcf",
      "page": "https://commons.wikimedia.org/wiki/File:Corbett_Falls,_Uttarakhand_1.jpg",
      "title": "Corbett Falls, Uttarakhand 1.jpg",
      "credit": "SHUVADIP - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/38b0f80bfb04a23e31243f9780f8f42f47ecd215bd6f0cd5523efe3f77bad255",
      "page": "https://commons.wikimedia.org/wiki/File:Beautiful_Corbett_Falls_01.jpg",
      "title": "Beautiful Corbett Falls 01.jpg",
      "credit": "Ana 182 - CC BY-SA 4.0"
    }
  ],
  "Garjiya Devi Temple": [
    {
      "src": "/api/images/14613b9f161b4b36a895d99107d7f1dab1f95da279a094ddb16094be24ae35ee",
      "page": "https://commons.wikimedia.org/wiki/File:Garjiya_devi_temple.jpeg",
      "title": "Garjiya devi temple.jpeg",
      "credit": "Unknown - Public domain"
    },
    {
      "src": "/api/images/798a4bb640e9f186d35529527d417e56bb2987f6b481087b82b3dbff81e053fa",
      "page": "https://commons.wikimedia.org/wiki/File:Garjiya_Devi_Temple_Ramnagar.jpg",
      "title": "Garjiya Devi Temple Ramnagar.jpg",
      "credit": "Anni in - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/77bb628a3d213e53a3bbcb15de5a95878679988b9219373963aa700dd5b54af9",
      "page": "https://commons.wikimedia.org/wiki/File:Garjiya_devi.jpeg",
      "title": "Garjiya devi.jpeg",
      "credit": "Unknown - Public domain"
    },
    {
      "src": "/api/images/97b34fdc7ce815d502838d4a27cbb5a6397233da24b29f297fe86ccc24ea5129",
      "page": "https://commons.wikimedia.org/wiki/File:Garjiya_Temple.jpg",
      "title": "Garjiya Temple.jpg",
      "credit": "Purukhanna0027 - CC BY-SA 4.0"
    }
  ],
  "Corbett Museum": [
    {
      "src": "/api/images/c9f3b9aac75ea7f57865e7ff0912c94473e444c04764c3668d37270fd2fadba3",
      "page": "https://commons.wikimedia.org/wiki/File:Corbett_House_at_Kaladhungi.png",
      "title": "Corbett House at Kaladhungi.png",
      "credit": "Harshoo19741 - CC BY-SA 4.0"
    }
  ],
  "Jungle safari (optional)": [
    {
      "src": "/api/images/361ad6f4babb9e350a265f71f5552ff35cad0fe70ae6f2327248c051de79faf1",
      "page": "https://commons.wikimedia.org/wiki/File:The_jungle_safari_in_Jhirna_Zone,_Jim_Corbett_National_Park.jpg",
      "title": "The jungle safari in Jhirna Zone, Jim Corbett National Park.jpg",
      "credit": "Dushyant Kaushik - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/7bababa81a212c4d1ce6e9befa896f9962b22485ba816f30e92a4d32de231df7",
      "page": "https://commons.wikimedia.org/wiki/File:Jim_Corbett_Park.jpg",
      "title": "Jim Corbett Park.jpg",
      "credit": "Swati Saxena - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/31fa6f3d54b25c8d6012d69048e3fec10af7f5e918f555ad639dda2c82445c76",
      "page": "https://commons.wikimedia.org/wiki/File:Jim_Corebtt_National_Park_India.jpg",
      "title": "Jim Corebtt National Park India.jpg",
      "credit": "Corbettparkindia - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/05a0b472936f3740025596150807bcf8cd2f6a6c8cd176eb602f2e4e6d38a82a",
      "page": "https://commons.wikimedia.org/wiki/File:Forests_of_jim_corbett_national_park.jpeg",
      "title": "Forests of jim corbett national park.jpeg",
      "credit": "Unknown - Public domain"
    }
  ],
  "Triveni Ghat": [
    {
      "src": "/api/images/88845e7c5b0263bb194fd5868cae241ad9b03da5e5afd73a5a0e1f4cdd8d00e8",
      "page": "https://commons.wikimedia.org/wiki/File:Ganga_Arti_At_Triveni_Ghat_In_Rishikesh.jpg",
      "title": "Ganga Arti At Triveni Ghat In Rishikesh.jpg",
      "credit": "Bhuvi Uniyal - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/72b8aab5051961ee5c786eb617f01b9c14dc005fb35e828b9eca126af4bb68bb",
      "page": "https://commons.wikimedia.org/wiki/File:Triveni_Ghat,_Rishikesh.jpg",
      "title": "Triveni Ghat, Rishikesh.jpg",
      "credit": "Puranastudy - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/d7a15f7d1c35d4545ca9e6e306614028853d89c808752e04b83d6315c8895dd6",
      "page": "https://commons.wikimedia.org/wiki/File:Triveni_Ghat_Rishikesh_02.jpg",
      "title": "Triveni Ghat Rishikesh 02.jpg",
      "credit": "ArmouredCyborg - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/6e6fc73acd90802984c6d1c0dd51ca0dedba24d072da89dfe104e8133d1416de",
      "page": "https://commons.wikimedia.org/wiki/File:Triveni_Ghat_Rishikesh_05.jpg",
      "title": "Triveni Ghat Rishikesh 05.jpg",
      "credit": "ArmouredCyborg - CC BY-SA 4.0"
    }
  ],
  "Parmarth Niketan": [
    {
      "src": "/api/images/2426054d2f72430515f3278858f9558afa6f938fbb54642f0296bb01e78ab769",
      "page": "https://commons.wikimedia.org/wiki/File:Front_entrance_of_the_Parmarth_Niketan,_in_Rishikesh,_Uttarakhand.jpg",
      "title": "Front entrance of the Parmarth Niketan, in Rishikesh, Uttarakhand.jpg",
      "credit": "Billjones94 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/3d028ae7bd88600b98ae900035d9901baf392bb09bb87292354fceaa5ba59d39",
      "page": "https://commons.wikimedia.org/wiki/File:Ratha_of_Arjuna_and_Krishna_at_the_Parmarth_Niketan,_in_Rishikesh,_Uttarakhand.jpg",
      "title": "Ratha of Arjuna and Krishna at the Parmarth Niketan, in Rishikesh, Uttarakhand.jpg",
      "credit": "Billjones94 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/41ff737dfe2304db6017835147eecd039f3a3ac63806affdaa9675d65c296d4c",
      "page": "https://commons.wikimedia.org/wiki/File:River_ghat_(of_River_Ganges)_at_the_Parmarth_Niketan,_in_Rishikesh,_Uttarakhand.jpg",
      "title": "River ghat (of River Ganges) at the Parmarth Niketan, in Rishikesh, Uttarakhand.jpg",
      "credit": "Billjones94 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/d9cfcd11f9088082d2da4fe544398bc7e74e28878549153a5c22d2c0fd8bed00",
      "page": "https://commons.wikimedia.org/wiki/File:Statue_of_lord_Shiva_at_the_Parmarth_Niketan,_in_Rishikesh,_Uttarakhand,_India.jpg",
      "title": "Statue of lord Shiva at the Parmarth Niketan, in Rishikesh, Uttarakhand, India.jpg",
      "credit": "Billjones94 - CC BY-SA 4.0"
    }
  ],
  "Ganga Aarti": [
    {
      "src": "/api/images/9645811268bf7ed67fb462c6084f62a841ff98134d27f8822b4b34aa714a1746",
      "page": "https://commons.wikimedia.org/wiki/File:GANGA_AARTI,_Rishikesh,INDIA,2024.jpg",
      "title": "GANGA AARTI, Rishikesh,INDIA,2024.jpg",
      "credit": "NITINRAJ0202 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/024366d91ceab0235ec8f825865033a5755b5e2252a35823e52f0bd8acfb9803",
      "page": "https://commons.wikimedia.org/wiki/File:Ken_Wieland_Ganga_Aarti_in_Rishikesh_(2).jpg",
      "title": "Ken Wieland Ganga Aarti in Rishikesh (2).jpg",
      "credit": "Ken Wieland - CC BY-SA 2.0"
    },
    {
      "src": "/api/images/f770b5bd483cfb66df8bd31f0ed1414eff83f70cf8198d20e1a280f6e38fe686",
      "page": "https://commons.wikimedia.org/wiki/File:Ganga_Aarti_ceremony_with_rows_of_lamps_and_devotees_in_Rishikesh,_India.jpg",
      "title": "Ganga Aarti ceremony with rows of lamps and devotees in Rishikesh, India.jpg",
      "credit": "The open draft - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/c699e44f51fb83ec66a968149f1421d4beb93465593946c36a8754213aa9b4e6",
      "page": "https://commons.wikimedia.org/wiki/File:Ganga_Aarti_2025.jpg",
      "title": "Ganga Aarti 2025.jpg",
      "credit": "Aditi Singh 7 - CC BY-SA 4.0"
    }
  ],
  "Lakshman Jhula": [
    {
      "src": "/api/images/fd4b65833dd46241d6ac027de9b10e0962a36a3c072cd6b78d4cd911ef95ff02",
      "page": "https://commons.wikimedia.org/wiki/File:Laxman_Jhula,_Rishikesh,_Uttarkhand,_India.jpg",
      "title": "Laxman Jhula, Rishikesh, Uttarkhand, India.jpg",
      "credit": "Deepanshu Mittall - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/b197b2b6b7ea261c9af8bf51f7ef1bb0af6d9257272b607eb7830972b91d575c",
      "page": "https://commons.wikimedia.org/wiki/File:Ganga_ghats,_Laxman_jhula,_Rishikesh_3.jpg",
      "title": "Ganga ghats, Laxman jhula, Rishikesh 3.jpg",
      "credit": "आशीष_भटनागर - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/b05cb89c0ab20d0f09f8fa2f3767b587ae7abf4315649b6f121323c087a2ecad",
      "page": "https://commons.wikimedia.org/wiki/File:Laxman_Jhula,_Rishikesh,_Uttaranchal.jpg",
      "title": "Laxman Jhula, Rishikesh, Uttaranchal.jpg",
      "credit": "Nilesh Keshri - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/286c3b9ef75fa75f09829732b94e5bbc1f75f700b438eddb961246c26663d88b",
      "page": "https://commons.wikimedia.org/wiki/File:Ganga_ghats,_Laxman_jhula,_Rishikesh_2.jpg",
      "title": "Ganga ghats, Laxman jhula, Rishikesh 2.jpg",
      "credit": "आशीष_भटनागर - CC BY-SA 3.0"
    }
  ],
  "Ram Jhula": [
    {
      "src": "/api/images/50defda90ff565b1a090af4cd0cb792d7ade5b14249205c701ccf73db334d810",
      "page": "https://commons.wikimedia.org/wiki/File:Ghats_on_the_Ganges_and_Ram_Jhula_bridge_at_Muni_ki_Reti,_Rishikesh.jpg",
      "title": "Ghats on the Ganges and Ram Jhula bridge at Muni ki Reti, Rishikesh.jpg",
      "credit": "Ajay Tallam from Milpitas, USA - CC BY-SA 2.0"
    },
    {
      "src": "/api/images/3e16e8ab7b474f0d6d553071f46ff227bb7938ed7d75b952919b5d3f511a8727",
      "page": "https://commons.wikimedia.org/wiki/File:Ram_Jhula_In_Evening.jpg",
      "title": "Ram Jhula In Evening.jpg",
      "credit": "Bhuvi Uniyal - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/21f0d6df539762448d8954c64314911b38bc23aaf6c4224483d5d03a94bf8c63",
      "page": "https://commons.wikimedia.org/wiki/File:Ram_Jhula_Night_View.jpg",
      "title": "Ram Jhula Night View.jpg",
      "credit": "Bhuvi Uniyal - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/9d558833e6c32953b80f6ee7d504457d932a95147313d748f3822a5f382f0039",
      "page": "https://commons.wikimedia.org/wiki/File:Ram_Jhula_Bridge_Night_View.jpg",
      "title": "Ram Jhula Bridge Night View.jpg",
      "credit": "Bhuvi Uniyal - CC BY-SA 4.0"
    }
  ],
  "Beatles Ashram": [
    {
      "src": "/api/images/47892f09b0330154d46bbff79224c1bef3bc5d564fc3ff718a8c3301153bc829",
      "page": "https://commons.wikimedia.org/wiki/File:I_am_the_Eggman,_Beatles_Ashram,_Rishikesh,_India.jpg",
      "title": "I am the Eggman, Beatles Ashram, Rishikesh, India.jpg",
      "credit": "Chris Dyer Peru - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/faf9ef44360cf9511cc248dd1d14ca7c28529fdf1cc029d306e90700f6ad217d",
      "page": "https://commons.wikimedia.org/wiki/File:Beatles_Ashram_03.jpg",
      "title": "Beatles Ashram 03.jpg",
      "credit": "Athulvis - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/32ffa09922f8aa2e11af407f0ce6eabf4c19821172922aaee0b0414c35c03d93",
      "page": "https://commons.wikimedia.org/wiki/File:Beatles_Ashram_02.jpg",
      "title": "Beatles Ashram 02.jpg",
      "credit": "Athulvis - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/5d9ef389c12c86e711eb2ea4a40c75098cf13efea4a8f97117db3b6f8f33ea98",
      "page": "https://commons.wikimedia.org/wiki/File:Beatles_Ashram_01.jpg",
      "title": "Beatles Ashram 01.jpg",
      "credit": "Athulvis - CC BY-SA 4.0"
    }
  ],
  "Neem Karoli Baba Ashram": [
    {
      "src": "/api/images/bf2c83c0495a19ee21e5d2d24b1bc1d85ace2ebbe02c4ee91ad636f671341267",
      "page": "https://commons.wikimedia.org/wiki/File:Sri_Neem_Karoli_Baba_Mandir_143411.jpg",
      "title": "Sri Neem Karoli Baba Mandir 143411.jpg",
      "credit": "Trop86 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/e73c3a5cd7dc566dc398a64459d6cf7a76cb4589bc187378a43acde27015a9c4",
      "page": "https://commons.wikimedia.org/wiki/File:2017-12-25-18-26-41-631_Neem_karoli_baba_ji_ka_ashram_2.jpg",
      "title": "2017-12-25-18-26-41-631 Neem karoli baba ji ka ashram 2.jpg",
      "credit": "Gagal Sharma - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/4497805acd6385f57f0cc91c4f1da94755f849144cb8439db62deb30644f73a9",
      "page": "https://commons.wikimedia.org/wiki/File:Kainchi_Dhaam_Neem_Karoli_Temple.jpg",
      "title": "Kainchi Dhaam Neem Karoli Temple.jpg",
      "credit": "Nickk Bisht - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/9b33563d924da30367076264646ad228f0224f09eefba2cc89ce5c9f6035d32d",
      "page": "https://commons.wikimedia.org/wiki/File:Neeb_karoli_baba_IMG_2025_05_17_15_16_25.jpg",
      "title": "Neeb karoli baba IMG 2025 05 17 15 16 25.jpg",
      "credit": "Pushkar2016 - CC0"
    }
  ],
  "Handicraft markets": [
    {
      "src": "/api/images/a3b959c693223092b883dbdc8e1127f23799591c97080ee3e6df9fe880ad1ead",
      "page": "https://commons.wikimedia.org/wiki/File:Rishikesh_views_-_during_LGFC_-_VOF_2019_(9).jpg",
      "title": "Rishikesh views - during LGFC - VOF 2019 (9).jpg",
      "credit": "Vinayaraj - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/854b434117f41a9ffe60c241a1a10e78ce4eca515cc3a252cb6ff37e739ec9ed",
      "page": "https://commons.wikimedia.org/wiki/File:Rishikesh_views_-_during_LGFC_-_VOF_2019_(25).jpg",
      "title": "Rishikesh views - during LGFC - VOF 2019 (25).jpg",
      "credit": "Vinayaraj - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/0641822f530a277f9fc67f1e8790360ea1256a8d24d4032698765a606cea0c4e",
      "page": "https://commons.wikimedia.org/wiki/File:Rishikesh_views_-_during_LGFC_-_VOF_2019_(27).jpg",
      "title": "Rishikesh views - during LGFC - VOF 2019 (27).jpg",
      "credit": "Vinayaraj - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/9e79a2a49fd1350d73544e3f33e7c604bc5bcbd8c07faf7892432c19b786cab6",
      "page": "https://commons.wikimedia.org/wiki/File:Rishikesh_views_-_during_LGFC_-_VOF_2019_(5).jpg",
      "title": "Rishikesh views - during LGFC - VOF 2019 (5).jpg",
      "credit": "Vinayaraj - CC BY-SA 4.0"
    }
  ],
  "Sahastradhara": [
    {
      "src": "/api/images/5ee2e3d8f1295a55638ad3bfa65fbfdee0a273ac7827985492b210f0ea3bf53c",
      "page": "https://commons.wikimedia.org/wiki/File:Sahastradhara_Temple_and_waterfall.png",
      "title": "Sahastradhara Temple and waterfall.png",
      "credit": "Maywe46 - CC0"
    },
    {
      "src": "/api/images/c2d0796220eb288aab964247b2f0fd76c5a9cb1beb0654bd2fab6d4e2eee1930",
      "page": "https://commons.wikimedia.org/wiki/File:Sahastradhara_DMC.jpg",
      "title": "Sahastradhara DMC.jpg",
      "credit": "The anuu - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/68a10c0a662802544e37fbc455c1ef85cd10301e1307d6c38ddb9dd57c50324b",
      "page": "https://commons.wikimedia.org/wiki/File:DRIKUNG_KAGYU_BUDDHIST_TEMPLE_NEAR_SAHASTRADHARA,_DEHRADUN_,UTTARAKHAND.jpg",
      "title": "DRIKUNG KAGYU BUDDHIST TEMPLE NEAR SAHASTRADHARA, DEHRADUN ,UTTARAKHAND.jpg",
      "credit": "Azhar23mak - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/1d8abba201077fdedac24ae3cc4290eba4e491f9ae813995f8f5e71fc559b6a3",
      "page": "https://commons.wikimedia.org/wiki/File:Akhil_gupta_akhil9tiet_entry_Sahastradhara.png",
      "title": "Akhil gupta akhil9tiet entry Sahastradhara.png",
      "credit": "Akhil9tiet - CC BY-SA 4.0"
    }
  ],
  "Robber's Cave": [
    {
      "src": "/api/images/cb8b144f976f491662741136637e0778952fe5a388265bd966a4fabc700644c7",
      "page": "https://commons.wikimedia.org/wiki/File:Section_of_Robber_Cave_Dehradun_Uttarakhand_India.jpg",
      "title": "Section of Robber Cave Dehradun Uttarakhand India.jpg",
      "credit": "Daniel Romanson - CC0"
    },
    {
      "src": "/api/images/c84a57b4c3cffbe5997de9d7486d19540777e89466c7ae219c0044141d1e20f8",
      "page": "https://commons.wikimedia.org/wiki/File:Amazing_view_of_Robber_Cave_Dehradun_Uttarakhand_India.jpg",
      "title": "Amazing view of Robber Cave Dehradun Uttarakhand India.jpg",
      "credit": "Daniel Romanson - CC0"
    },
    {
      "src": "/api/images/dfd7e6b6682b5e8b58221f4e15bf38a9110cde50c574048ee7f7eff94fa9c9fb",
      "page": "https://commons.wikimedia.org/wiki/File:Robber%27s_Cave_Dehradun.jpg",
      "title": "Robber's Cave Dehradun.jpg",
      "credit": "Nandanautiyal - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/f5786b6681506f20ba59de3f7498b7e8eeb767cbe0bed20c860e8165850b9d52",
      "page": "https://commons.wikimedia.org/wiki/File:Robber%27s_cave_or_Gucchu_pani,_Dehradun.jpg",
      "title": "Robber's cave or Gucchu pani, Dehradun.jpg",
      "credit": "Erebus oneiros - CC0"
    }
  ],
  "Mall Road": [
    {
      "src": "/api/images/b824b8e3bcca68a993b13f7e6c028c45d46023a510bb09ab4e27acf6cab391a3",
      "page": "https://commons.wikimedia.org/wiki/File:Mall_Road,_Mussoorie_03.JPG",
      "title": "Mall Road, Mussoorie 03.JPG",
      "credit": "Harshanh - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/2432c7623d15a5913570c00c3b37237307bceb000ab29d9fbc3c0006f2e3675e",
      "page": "https://commons.wikimedia.org/wiki/File:Mussoorie_view_from_Mall_road_09.JPG",
      "title": "Mussoorie view from Mall road 09.JPG",
      "credit": "Harshanh - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/60f103c3d61a2140470dc6a02c675cc4bbfa1b14ac82c9a72b82ebe1af100261",
      "page": "https://commons.wikimedia.org/wiki/File:Mussoorie_view_from_Mall_road_08.JPG",
      "title": "Mussoorie view from Mall road 08.JPG",
      "credit": "Harshanh - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/466e046ccae0d62578c8f7045116ce7a62bcdfc8409c6bf844eb268f1f7f936b",
      "page": "https://commons.wikimedia.org/wiki/File:Horses_at_Mall_Road,_Mussoorie_06.JPG",
      "title": "Horses at Mall Road, Mussoorie 06.JPG",
      "credit": "Harshanh - CC BY-SA 3.0"
    }
  ],
  "Kulri Bazaar": [
    {
      "src": "/api/images/c61b722a25e90fb0903bfce5c5d3f0dc410dea62f45e36467623a812928d04e7",
      "page": "https://commons.wikimedia.org/wiki/File:LANDOUR_BAZAAR,_MUSSOORIE.jpg",
      "title": "LANDOUR BAZAAR, MUSSOORIE.jpg",
      "credit": "Kinsley Bros. - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/7b15226abc8a8293a85629a7013bbc7c6f623329bbdaba7b92967995ae472117",
      "page": "https://commons.wikimedia.org/wiki/File:Kulri-bazaar_0.jpg",
      "title": "Kulri-bazaar 0.jpg",
      "credit": "Clifton & Co. - CC BY 4.0"
    },
    {
      "src": "/api/images/a013373cf238260a6b42ce88e84ec0c66ddf49e1cb129a2f6befc95d6009dc5d",
      "page": "https://commons.wikimedia.org/wiki/File:Mussoorie_Bazaar_from_Landour_(5275310799).jpg",
      "title": "Mussoorie Bazaar from Landour (5275310799).jpg",
      "credit": "Paul Hamilton - CC BY-SA 2.0"
    },
    {
      "src": "/api/images/43a1149d92565871233ffe2612bfeab828788bc4b3c68d449e4ab6c93090e48d",
      "page": "https://commons.wikimedia.org/wiki/File:Mussoorie_from_Sisters_Bazaar_(5284539228).jpg",
      "title": "Mussoorie from Sisters Bazaar (5284539228).jpg",
      "credit": "Paul Hamilton - CC BY-SA 2.0"
    }
  ],
  "Kempty Falls": [
    {
      "src": "/api/images/05563fc2008359e16ee6a8ccc7dd4a4d089368082b6abcf2e33d94b157cec298",
      "page": "https://commons.wikimedia.org/wiki/File:Kempty_Falls_Mussoorie_2.jpg",
      "title": "Kempty Falls Mussoorie 2.jpg",
      "credit": "Inder S Kharayat - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/0a56c810c3dbf891c7d2b49a5040975a7711fe261ffb7068339f5c6cdc6f727c",
      "page": "https://commons.wikimedia.org/wiki/File:Kempty_Falls,_Mussoorie_Postcard.jpg",
      "title": "Kempty Falls, Mussoorie Postcard.jpg",
      "credit": "Kinsley Bros - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/ae2fd7d975cf3038f90536986011de37d9ae9f734db84dffb39b3846dff0f3be",
      "page": "https://commons.wikimedia.org/wiki/File:Kempty_Falls_at_Lakhwad,_Uttarakhand_01.jpg",
      "title": "Kempty Falls at Lakhwad, Uttarakhand 01.jpg",
      "credit": "Pinakpani - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/577444fb3b0a4fa0ba83a261ba2c0e7b9019de67543e26efc2dd074836124ccf",
      "page": "https://commons.wikimedia.org/wiki/File:Kempty_Falls_at_Lakhwad,_Uttarakhand_03.jpg",
      "title": "Kempty Falls at Lakhwad, Uttarakhand 03.jpg",
      "credit": "Pinakpani - CC BY-SA 4.0"
    }
  ],
  "Gun Hill": [
    {
      "src": "/api/images/de06bf65827d1188b57abe23a0d5b991358bf9c4e6bd7a0be95b1bf286bca8e3",
      "page": "https://commons.wikimedia.org/wiki/File:Gun_hill,_Mussoorie_09.JPG",
      "title": "Gun hill, Mussoorie 09.JPG",
      "credit": "Harshanh - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/686245c9382bb584e25603cee530d2c97b56fd6643459372c1244926fca1780a",
      "page": "https://commons.wikimedia.org/wiki/File:Gun_hill,_Mussoorie_08.JPG",
      "title": "Gun hill, Mussoorie 08.JPG",
      "credit": "Harshanh - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/29ade79683ae53e7e334571fa07aa25de7f2685a15b38d4204662ab76503b7fb",
      "page": "https://commons.wikimedia.org/wiki/File:Gun_hill,_Mussoorie_03.JPG",
      "title": "Gun hill, Mussoorie 03.JPG",
      "credit": "Harshanh - CC BY-SA 3.0"
    },
    {
      "src": "/api/images/fc09048d2372a845639149c5de33f92965f825ed41d4772a83a4b044187bca51",
      "page": "https://commons.wikimedia.org/wiki/File:Gun_hill,_Mussoorie_01.JPG",
      "title": "Gun hill, Mussoorie 01.JPG",
      "credit": "Harshanh - CC BY-SA 3.0"
    }
  ],
  "Company Garden": [
    {
      "src": "/api/images/c35b24d8989a5c4691656ee00f463f68f80505be0c2ca5af9147725bf0d8a183",
      "page": "https://commons.wikimedia.org/wiki/File:Company_garden_Mussoorie_waterfall.jpg",
      "title": "Company garden Mussoorie waterfall.jpg",
      "credit": "Navneet Sharma - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/577d5e82090ab185287368805976e846a4db31ae2ce0357f69e6403743a93ec6",
      "page": "https://commons.wikimedia.org/wiki/File:Company_Garden,_Mussoorie_,_Uttrakhand.jpg",
      "title": "Company Garden, Mussoorie , Uttrakhand.jpg",
      "credit": "Nargiskhn4 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/6397835309120b6306ea8bcadbf274cef6102c1579a19e3229af751fc07a7740",
      "page": "https://commons.wikimedia.org/wiki/File:Flower_nursery_at_Company_Garden_in_Mussoorie_33.jpg",
      "title": "Flower nursery at Company Garden in Mussoorie 33.jpg",
      "credit": "Pinakpani - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/d1ad833f57a1728062690a7a1c13e4a910aaa6d2a11d11524ccc4d43dc63b791",
      "page": "https://commons.wikimedia.org/wiki/File:Flower_nursery_at_Company_Garden_in_Mussoorie_10.jpg",
      "title": "Flower nursery at Company Garden in Mussoorie 10.jpg",
      "credit": "Pinakpani - CC BY-SA 4.0"
    }
  ],
  "Lal Tibba": [
    {
      "src": "/api/images/e9068ff3ffdc45a4a11a678a0bf6a9345b4f333934c05a303aede653f3f7149e",
      "page": "https://commons.wikimedia.org/wiki/File:Lal_Tibba_and_Childers_.jpg",
      "title": "Lal Tibba and Childers .jpg",
      "credit": "Robertyadav44 - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/cf56f591b37c59008c36b0d7ff140e9aa4e8dc7578688726b02b97b571e01cb3",
      "page": "https://commons.wikimedia.org/wiki/File:Lal_Tibba_-_panoramio.jpg",
      "title": "Lal Tibba - panoramio.jpg",
      "credit": "Abhay Gobade - CC BY 3.0"
    },
    {
      "src": "/api/images/c35a7be739a6d565f16d3e676d057b74f53f84d28709cccfe66fccd6b33e893f",
      "page": "https://commons.wikimedia.org/wiki/File:Lal_Tibba_forests.jpg",
      "title": "Lal Tibba forests.jpg",
      "credit": "Totopoto - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/134d556ac42929e99f0514b2942d5f6bd98add88e1abaaa9536a8d0bb4d380f3",
      "page": "https://commons.wikimedia.org/wiki/File:Lal_Tibba_(5281203549).jpg",
      "title": "Lal Tibba (5281203549).jpg",
      "credit": "Paul Hamilton - CC BY-SA 2.0"
    }
  ],
  "Landour": [
    {
      "src": "/api/images/0713c400d3c0ecc61720f05e028f365db3f7a40cc359bdd6fe66590d3bef26a9",
      "page": "https://commons.wikimedia.org/wiki/File:Kellogg_Memorial_Church_in_Landour,_Mussoorie.jpg",
      "title": "Kellogg Memorial Church in Landour, Mussoorie.jpg",
      "credit": "Mark Windsor - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/c3b3ae17118698352b86c8ad30258ceeb9e40d6fe4646bdd247c99f1ae60b324",
      "page": "https://commons.wikimedia.org/wiki/File:MUSSOORIE_FROM_LANDOUR.jpg",
      "title": "MUSSOORIE FROM LANDOUR.jpg",
      "credit": "Kinsley Bros. - CC BY-SA 4.0"
    },
    {
      "src": "/api/images/d02c71792889f7de1a6f4d550010f60b59741144b1acd1b1731812fc39c983c3",
      "page": "https://commons.wikimedia.org/wiki/File:Woodstock_school,_Landour_Cantonment,_Mussoorie,_Uttarakhand_India_2010.jpg",
      "title": "Woodstock school, Landour Cantonment, Mussoorie, Uttarakhand India 2010.jpg",
      "credit": "Paul Hamilton - CC BY-SA 2.0"
    },
    {
      "src": "/api/images/7515867861aed07af24f54e0f589eadf775f1de3417098cb0140934b73efe84a",
      "page": "https://commons.wikimedia.org/wiki/File:Snow_in_Mussoorie_(14808257956).jpg",
      "title": "Snow in Mussoorie (14808257956).jpg",
      "credit": "Paul Hamilton - CC BY-SA 2.0"
    }
  ]
}

export const SEEDED_STAYS: Record<string, DayStay> = {
  "almora": {
    "id": "almora",
    "name": "The Mountain Paradise Resort",
    "location": "Paparsali, Almora",
    "address": "Village NTD Paparsali, Binsar Road, Almora, Uttarakhand 263601",
    "website": "https://themountainparadise.com/",
    "note": "Ridge-top cottage resort along Binsar Road (~3 km from Mall Road) with cedar-lined lawns, bonfire evenings and wide Kumaon views.",
    "highlights": [
      "Balcony cottages",
      "Pine & Peak dining",
      "Bonfire lawns",
      "Himalayan ridge views"
    ],
    "checkIn": "1:00 PM",
    "checkOut": "11:00 AM",
    "images": [
      {
        "src": "/api/images/6271f0fd7dbbc11e5b4ee0ba54739087ed941d006846b7a568d55b4188780663",
        "page": "https://themountainparadise.com/gallery/",
        "title": "The Mountain Paradise Resort exterior",
        "credit": "The Mountain Paradise Resort"
      },
      {
        "src": "/api/images/6b991daf5144dca641c5215991d6434d55fbc8f030ed9bcb628b75426fcc58c5",
        "page": "https://themountainparadise.com/gallery/",
        "title": "Ridge views at The Mountain Paradise Resort",
        "credit": "The Mountain Paradise Resort"
      },
      {
        "src": "/api/images/75fdcaeecb7919faf2a199430a4e6515842d0390b1d2bf9061ac5cb7042d339a",
        "page": "https://themountainparadise.com/gallery/",
        "title": "Resort grounds and seating",
        "credit": "The Mountain Paradise Resort"
      },
      {
        "src": "/api/images/60ab95fce9536eb86d8e8cf30110d5b47da27cf7a75f9e621be34db58b673483",
        "page": "https://themountainparadise.com/",
        "title": "The Stone Castle cottage suite",
        "credit": "The Mountain Paradise Resort"
      }
    ]
  },
  "bhimtal": {
    "id": "bhimtal",
    "name": "The Nature's Green Resort",
    "location": "Suriyagaon Road, Bhimtal",
    "address": "Suriyagaon Road, Near Naldamyanti Tal, Bhagtpura, Bhimtal, Uttarakhand 263127",
    "website": "https://www.hellohotelsindia.com/the-natures-green-resort/",
    "note": "Quiet forested retreat near Naldamyanti Tal, roughly 2 km from Bhimtal Lake, with valley-facing balconies and garden lawns.",
    "highlights": [
      "Valley-view balconies",
      "Forest-edge quiet",
      "Multi-cuisine dining",
      "Outdoor pool & games"
    ],
    "images": [
      {
        "src": "/api/images/90ecd318dfa8000df8941433e8fe43bc78848bdfa20ff858ef85bda6f5b74340",
        "page": "https://www.hellohotelsindia.com/the-natures-green-resort/",
        "title": "The Nature's Green Resort in Bhimtal",
        "credit": "Hello Hotels India"
      },
      {
        "src": "/api/images/6f6cd868fdbe5b3ad484a2cf359b8c8bc884a0c41db3e0dc8f3339b606d561cc",
        "page": "https://www.hellohotelsindia.com/the-natures-green-resort/",
        "title": "Luxury bungalow accommodation",
        "credit": "Hello Hotels India"
      },
      {
        "src": "/api/images/401b12837ed3b4f9db0e2e6851e704730163d4656312308c8fd3edece346c601",
        "page": "https://www.hellohotelsindia.com/the-natures-green-resort/",
        "title": "Modern chalet rooms",
        "credit": "Hello Hotels India"
      },
      {
        "src": "/api/images/3c9a575654ba9843633045a55aa9f07217867f2d42f46f595f2b32f5254d142f",
        "page": "https://www.hellohotelsindia.com/the-natures-green-resort/",
        "title": "Resort dining space",
        "credit": "Hello Hotels India"
      }
    ]
  },
  "corbett": {
    "id": "corbett",
    "name": "Tiaraa Hotels & Resorts",
    "location": "Ramnagar, Jim Corbett",
    "address": "Shivlalpur Pandey, NH 309, Ramnagar, Jim Corbett, Uttarakhand 244715",
    "website": "https://www.tiaraahotels.com/jim-corbett",
    "note": "Luxury jungle resort near the Corbett safari gates on NH 309, set amid mango orchards with winter bonfires, a pool deck and spa.",
    "highlights": [
      "Mango orchard lawns",
      "Outdoor pool",
      "Royal Spa",
      "Safari travel desk"
    ],
    "images": [
      {
        "src": "/api/images/c934e824973b1351082086ddc40c9b2c4b658efc1cdb554067c58cb64b2008bf",
        "page": "https://www.tiaraahotels.com/jim-corbett",
        "title": "Tiaraa Hotels & Resorts, Jim Corbett",
        "credit": "Tiaraa Hotels & Resorts"
      },
      {
        "src": "/api/images/259ae8ffe42d187c6080fd41ed674d3a8bcf63e52f6d3c9cf288d05a9bfbedb4",
        "page": "https://www.tiaraahotels.com/jim-corbett",
        "title": "Resort grounds and lawns",
        "credit": "Tiaraa Hotels & Resorts"
      },
      {
        "src": "/api/images/6628999146982596dc25814245a9d715aaea85eab932f997f4836f23e8777934",
        "page": "https://www.tiaraahotels.com/jim-corbett",
        "title": "Poolside and property view",
        "credit": "Tiaraa Hotels & Resorts"
      },
      {
        "src": "/api/images/71006c789bad95a8910fd9ead0236cbe4066fc136c041f0fb9f09e9fe8bd6652",
        "page": "https://www.tiaraahotels.com/jim-corbett",
        "title": "Rooms and resort interiors",
        "credit": "Tiaraa Hotels & Resorts"
      }
    ]
  },
  "rishikesh": {
    "id": "rishikesh",
    "name": "Indira Nikunj Rubystone Exotic",
    "location": "Muni Ki Reti, Rishikesh",
    "address": "Lane No. 40, Dayanand Marg, Sheesham Jhaari, Muni Ki Reti, Rishikesh, Uttarakhand 249137",
    "website": "https://indiranikunj.com/",
    "note": "Boutique stay steps from the Ganga banks and Ram Jhula, topped by the panoramic Namaste Organic Café and wellness spa.",
    "highlights": [
      "Near Ram Jhula",
      "Rooftop Ganga-view café",
      "Healers Spa",
      "Yoga & meditation"
    ],
    "images": [
      {
        "src": "/api/images/42ff88205ba108e1b6252fb1f87449509b2adbc66bd897ce23efcbc0aacd7ae6",
        "page": "https://indiranikunj.com/",
        "title": "Indira Nikunj Rubystone Exotic",
        "credit": "Indira Nikunj Rubystone Exotic"
      },
      {
        "src": "/api/images/3963e17b1ac5a35dd6e547a92dbf01e5450e88e08c7a73139c76c08b0c87fb4c",
        "page": "https://indiranikunj.com/",
        "title": "Indira Nikunj rooms and facade",
        "credit": "Indira Nikunj Rubystone Exotic"
      },
      {
        "src": "/api/images/7f65682e7a6011276b78470f881dcc307bd2f9bb5a498a7df33f693f4d0487e8",
        "page": "https://indiranikunj.com/",
        "title": "Suite and terrace ambience",
        "credit": "Indira Nikunj Rubystone Exotic"
      },
      {
        "src": "/api/images/799ab174c2e8be4c4c7c1b93f8ea4dd318d650736cd1682f699d0abf1a018329",
        "page": "https://indiranikunj.com/",
        "title": "Property interiors",
        "credit": "Indira Nikunj Rubystone Exotic"
      }
    ]
  },
  "mussoorie": {
    "id": "mussoorie",
    "name": "Notting Hill",
    "location": "The Mall Road, Mussoorie",
    "address": "Radisson Road, Library Chowk, The Mall Road, Mussoorie, Uttarakhand 248179",
    "website": "https://nottinghillmussoorie.co.in/",
    "note": "Boutique 4-star hillside stay perched just above Library Chowk with valley-facing rooms and easy walking access to Mall Road.",
    "highlights": [
      "Steps from Mall Road",
      "Valley-view balconies",
      "In-house dining",
      "On-site parking"
    ],
    "images": [
      {
        "src": "/api/images/e5d305b15af6932b797da4157d8a269ed34aa15acd60f497378fefdb52b7f61d",
        "page": "https://nottinghillmussoorie.co.in/",
        "title": "Notting Hill, Mussoorie exterior",
        "credit": "Notting Hill Mussoorie"
      },
      {
        "src": "/api/images/aa5495ce3a533e3179296b84036b94d9307402e365f98a65000335e64ca05afa",
        "page": "https://nottinghillmussoorie.co.in/",
        "title": "Valley-view guest room",
        "credit": "Notting Hill Mussoorie"
      },
      {
        "src": "/api/images/8bbe0b5ccbb4579e22f892cb537368215140d9887556a1bf2fb1a4d5fdfa69d2",
        "page": "https://nottinghillmussoorie.co.in/",
        "title": "In-house restaurant",
        "credit": "Notting Hill Mussoorie"
      },
      {
        "src": "/api/images/3a6ce8a48bc89defcace3da1290d80c4e7b3d2401ce491773253b69c04f4f44a",
        "page": "https://nottinghillmussoorie.co.in/",
        "title": "Notting Hill Mussoorie property view",
        "credit": "Notting Hill Mussoorie"
      }
    ]
  }
}
