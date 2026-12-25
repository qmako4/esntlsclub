(function(){
  const SHOPIFY_HOST = 'nr00an-yh.myshopify.com';
  const R2_PUBLIC = 'https://pub-43c9cf7fd2904289881c21839332521c.r2.dev/';
  const PRODUCT_FEED_URL = '/media/products.json';
  const CART_KEY = 'esntls_cart_v1';
  const B30_BUNDLE_CODE = 'B30PAIR';
  const B30_BUNDLE_DISCOUNT = 19.99;
  const B30_PRODUCT_IDS = new Set(['7','8','9','10','11','12','13','14','15','16','17','18']);
  const B22_BUNDLE_CODE = 'B22PAIR';
  const B22_BUNDLE_DISCOUNT = 29.99;
  const B22_PRODUCT_IDS = new Set(['1','2','3','4','5','6']);
  const AIR_PRO_ADDON_CODE = 'AIRPROADDON';
  const AIR_PRO_ADDON_DISCOUNT = 10.00;
  const AIR_PRO_PRODUCT_IDS = new Set(['54']);
  // Same dates, minimum and amount as the BOXINGDAY15 discount in Shopify.
  const BOXING_DAY = {code:'BOXINGDAY15', discount:15, minimum:99, start:Date.UTC(2026,11,24), end:Date.UTC(2026,11,28,23,59,59)};
  const STANDARD_DELIVERY_PARKA_IDS = new Set(['21','22','23','24','27','28']);

// Owner-directed availability snapshot, 19 Oct 2026: no recorded sales in the
// 30-day Shopify report; products created after 18 Sep are excluded.
const WITHDRAWN_SITE_IDS=new Set(["1","3","4","5","6","8","13","14","16","17","18","19","20","28","30","31","32","34","35","39","40","44","45","46","47","48","49","50","51","53","57","58","59","60","61","62","63","64","65","66","67","68","69","70","71","72","73","74","75","76","77","79","80","81","82","84","85","86","83","87","88","89","91"]);
const WITHDRAWN_SHOPIFY_IDS=new Set(["9279138595066","9279202197754","9279202296058","9279202328826","9279202394362","9279202590970","9279202853114","9279202918650","9279203115258","9279203148026","9279203246330","9279203311866","9279203377402","9279204622586","9279204917498","9279205048570","9279205146874","9279205409018","9279205572858","9279205835002","9279205867770","9279206064378","9279206129914","9279206195450","9279206293754","9279206359290","9279206424826","9279206457594","9279206555898","9279206654202","9279206883578","9279206981882","9279207014650","9279207080186","9279207145722","9279207244026","9279409127674","9283221061882","9283279552762","9285497585914","9285517738234","9287500333306","9287562035450","9287599751418","9288146911482","9288158347514","9288162279674","9306730889466","9306738491642","9309225844986","9310228939002","9365984674042","9365984739578","9366508536058","9366847029498","9367045144826","9369071845626","9369269993722","9369855459578","9370521895162","9383697613050","9384106131706","9393738580218","9444484186362"]);

function restoredStandardFootwear(item){
  const id=String(item?.dbId??item?.productId??item?.id??'').replace(/^r2_/,'');
  return ['7','8','9','10','11','12','13','14','15','16','17','18','37','38','42','43','44','45','56'].includes(id);
}

function isOrangeUK9Product(item){if(restoredStandardFootwear(item))return false;const id=String(item&&(item.dbId!=null?item.dbId:(item.productId||item.id))||'').replace(/^r2_/,'').split('/').pop();return id==='45'||id==='9279206129914';}

// Owner request, 11 Dec 2026: these trainers keep their tracked next-day stock
// as it is, and every size is always open for 7-14 day delivery through the
// product's own Shopify placeholder (active, untracked, keeps selling). Their
// pages also tell shoppers to size up one.
const SIZE_UP_STANDARD_FOOTWEAR={
  '123':['68632533893370','68632533926138','68632533958906','68632533991674','68632534024442','68632534057210','68632534089978','68632534122746'], // Classic Flat Sneakers
  '124':['68633505038586','68633505071354','68633505104122','68633505136890','68633505169658','68633505202426','68633505235194','68633505267962'], // Classic Cloud Trainers - Blue
  '125':['68634190676218','68634190708986','68634190741754','68634190774522','68634190807290','68634190840058','68634190872826','68634190905594'], // Cloud Runners - Light Blue
  '127':['68682932551930','68682932584698','68682932617466','68682932650234','68682932683002','68682932715770','68682932748538','68682932781306'], // Cloud Runners - White and Black
  '128':['68687954608378','68687954641146','68687954673914','68687954706682','68687954739450','68687954772218','68687954804986','68687954837754'], // Classic Soco Runners - Pink
  '129':['68687966404858','68687966437626','68687966470394','68687966503162','68687966535930','68687966568698','68687966601466','68687966634234'], // Basic Hiking Trainers - Black
  '133':['68791216242938','68791216275706','68791216308474','68791216341242','68791216374010','68791216406778','68791216439546','68791216472314'], // Classic Hiking Sneakers - White
  '135':['68791500767482','68791500800250','68791500833018','68791500865786','68791500898554','68791500931322','68791500964090','68791500996858'] // Classic Bouncing Sneakers - Suede Grey
};
const SIZE_UP_FOOTWEAR_SIZES=['UK 5','UK 6','UK 7','UK 8','UK 9','UK 10','UK 11','UK 12'];
function sizeUpFootwearId(item){
  const id=String(item?.dbId??item?.productId??item?.id??'').replace(/^r2_/,'');
  return Object.prototype.hasOwnProperty.call(SIZE_UP_STANDARD_FOOTWEAR,id)?id:'';
}
function isSizeUpFootwear(item){return Boolean(sizeUpFootwearId(item));}
function withStandardFootwearSizes(item){
  const id=sizeUpFootwearId(item);
  if(!id)return item;
  const options=String(item.delivery||'').split(',').map(option=>option.trim()).filter(Boolean);
  if(!options.some(option=>/7\s*[-–]\s*14/.test(option)))options.push('7-14 Days');
  const variants=Object.fromEntries(SIZE_UP_FOOTWEAR_SIZES.map((size,index)=>[size,SIZE_UP_STANDARD_FOOTWEAR[id][index]]));
  return Object.assign({},item,{
    deliveryConfigured:true,
    delivery:options.join(','),
    sizes:SIZE_UP_FOOTWEAR_SIZES.slice(),
    availableSizes:SIZE_UP_FOOTWEAR_SIZES.slice(),
    shopifyVariants:variants
  });
}

function hasThreeDayDelivery(item){
  return String(item?.delivery||'').split(',').some(option=>option.trim()==='3 Days');
}

function storeItemUnavailable(item){
  if(hasThreeDayDelivery(item))return false;
  if(restoredStandardFootwear(item))return false;
  const sourceId=String(item?.dbId??item?.productId??item?.id??'');
  const id=String(item?.dbId!=null?item.dbId:(item?.productId||item?.id||'')).replace(/^r2_/,'');
  if(item&&item.deliveryConfigured&&/7\s*[-–]\s*14/i.test(item.delivery||''))return false;
  if(STANDARD_DELIVERY_PARKA_IDS.has(id))return false;
  if(!/^fast-\d+$/.test(sourceId))return true;
  if(isOrangeUK9Product(item))return !!(item.variantId&&String(item.variantId).split('/').pop()!=='49074583961850');
  if(!item)return false;
  const linked=String(item.shopifyProductId||(item.shopifyPlaceholder&&item.shopifyPlaceholder.shopifyProductId)||'').split('/').pop();
  return WITHDRAWN_SITE_IDS.has(id)||WITHDRAWN_SHOPIFY_IDS.has(id.split('/').pop())||WITHDRAWN_SHOPIFY_IDS.has(linked);
}
function applyStoreAvailability(item){
  item=withStandardFootwearSizes(item);
  if(restoredStandardFootwear(item)){
    const price=item.sellingPrice||(item.price&&item.price!=='Out of stock'?item.price:(Number(item.id)<=18?'£99.99':'£59.99'));
    return {...item,price,withdrawn:false};
  }
  if(isOrangeUK9Product(item))return Object.assign({},item,{price:'£59.99',originalPrice:item.originalPrice||'',withdrawn:false,sizes:['UK 9'],availableSizes:['UK 9'],shopifyVariants:{'UK 9':'49074583961850'},shopifyVariantId:'49074583961850',timedSale:null,shopifyPlaceholder:Object.assign({},item.shopifyPlaceholder||{},{sizes:['UK 9'],variants:{'UK 9':'49074583961850'},variantCount:1})});
  return storeItemUnavailable(item)?Object.assign({},item,{price:'Out of stock',originalPrice:'',withdrawn:true,timedSale:item.timedSale?Object.assign({},item.timedSale,{active:false}):null}):item;
}


  let cataloguePromise = null;
  let repairPromise = null;

  function ensureNoReferrer(){
    let meta = document.querySelector('meta[name="referrer"]');
    if(!meta){
      meta = document.createElement('meta');
      meta.name = 'referrer';
      document.head.appendChild(meta);
    }
    meta.content = 'no-referrer';
  }

  function escapeHTML(value){
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(char){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
    });
  }

  function cleanId(value){
    const raw = String(value || '');
    const match = raw.match(/(\d+)(?:\D*)$/);
    return match ? match[1] : '';
  }

  function productId(product){
    return String(product && product.dbId != null ? product.dbId : (product && (product.id || product.productId) || '')).replace(/^r2_/,'');
  }

  function isShopifyProductUrl(url){
    return /^https?:\/\/[^/]*myshopify\.com\/products\//i.test(String(url || ''));
  }

  function displayPrice(value){
    const price = String(value == null ? '' : value);
    if(!price || price === 'Out of stock' || /[£$]/.test(price)) return price;
    return '£' + price;
  }

  function timedSaleState(product, now){
    const sale = product && product.timedSale;
    if(!sale || sale.active === false) return null;
    const endsAt = Date.parse(sale.endsAt || sale.endAt || '');
    if(!Number.isFinite(endsAt) || endsAt <= (now || Date.now())) return null;
    return {
      salePrice: sale.salePrice || product.price,
      regularPrice: sale.regularPrice || product.originalPrice || '',
      endsAt
    };
  }

  function effectiveProductPrice(product){
    const rawSale = product && product.timedSale;
    const sale = timedSaleState(product);
    if(!sale){
      const expiredRegular = rawSale && rawSale.active !== false && (rawSale.regularPrice || product.originalPrice);
      return expiredRegular ? Object.assign({}, product, {price: expiredRegular, originalPrice: '', timedSale: Object.assign({}, rawSale, {active:false})}) : product;
    }
    return Object.assign({}, product, {
      price: sale.salePrice,
      originalPrice: sale.regularPrice,
      timedSale: Object.assign({}, product.timedSale, sale)
    });
  }

  function splitList(value){
    if(Array.isArray(value)) return value.map(String).map(v => v.trim()).filter(Boolean);
    return String(value || '').split(',').map(v => v.trim()).filter(Boolean);
  }

  function uniqueValues(values){
    return Array.from(new Set(values.map(value => String(value).trim()).filter(Boolean)));
  }

  function isSizeOptionName(name){
    return /^sizes?$/i.test(String(name || '').trim());
  }

  function variantKeyParts(key){
    const text = String(key || '');
    return (text.includes('|') ? text.split('|') : text.split(/\s+\/\s+/))
      .map(part => part.trim())
      .filter(Boolean);
  }

  function isFootwear(product){
    return /\b(footwear|sneakers?|shoes?|runners?|b22|b30|asics|sandals?|slides?|sliders?)\b/i.test([product && product.name, product && product.n, product && product.category, product && product.cat, product && product.brand].join(' '));
  }

  function inferSizes(product){
    if(isOrangeUK9Product(product))return ['UK 9'];
    const explicit = splitList(product && (product.sizes || product.size || product.availableSizes));
    if(explicit.length) return explicit;
    const placeholderSizes = splitList(product && product.shopifyPlaceholder && product.shopifyPlaceholder.sizes);
    if(placeholderSizes.length) return placeholderSizes;
    const keys = Object.keys(product && (product.shopifyVariants || product.variantIds || {}) || {});
    const optionKeys = keys.map(key => variantKeyParts(key)[0]).filter(Boolean);
    if(optionKeys.length) return uniqueValues(optionKeys);
    if(isFootwear(product)) return ['UK 5','UK 6','UK 7','UK 8','UK 9','UK 10','UK 11','UK 12'];
    if(/\b(shirts?|t-?shirts?|hoodies?|tracksuits?|shorts?|jackets?|clothing|pants|joggers?)\b/i.test([product && product.name, product && product.n, product && product.category, product && product.cat].join(' '))){
      return ['XS','S','M','L','XL'];
    }
    return [];
  }

  function variationName(product){
    return product && (product.variationName || product.variantOptionName || product.optionName || (product.shopifyPlaceholder && product.shopifyPlaceholder.variationName)) || '';
  }

  function variationValues(product){
    return splitList(product && (product.variationValues || product.variants || product.variantValues || (product.shopifyPlaceholder && product.shopifyPlaceholder.variationValues)));
  }

  function optionDefinitions(product){
    const defs = [];
    const sizes = inferSizes(product);
    if(sizes.length) defs.push({name:'Size', values:sizes, required:true});
    const values = variationValues(product);
    const name = variationName(product);
    if(values.length && !isSizeOptionName(name)) defs.push({name:name || 'Style', values, required:true});
    return defs;
  }

  function variantEntries(product){
    if(isOrangeUK9Product(product))return [{id:'49074583961850',options:{Size:'UK 9'},title:'UK 9'}];
    const source = product && (product.shopifyVariants || product.variantIds || product.variantsMap);
    if(Array.isArray(source)){
      return source.map(entry => ({
        id: cleanId(entry.id || entry.variantId || entry.shopifyVariantId),
        options: entry.options || entry.selectedOptions || {},
        title: entry.title || ''
      })).filter(entry => entry.id);
    }
    if(source && typeof source === 'object'){
      return Object.entries(source).map(([key,value]) => {
        const parts = variantKeyParts(key);
        const options = {};
        if(parts[0]) options.Size = parts[0];
        if(parts[1]) options[variationName(product) || 'Style'] = parts[1];
        return {id:cleanId(value), options, title:key};
      }).filter(entry => entry.id);
    }
    const single = cleanId(product && (product.shopifyVariantId || product.variantId || product.defaultVariantId));
    return single ? [{id:single, options:{}, title:'Default'}] : [];
  }

  function selectedVariantId(product, selections){
    const entries = variantEntries(product);
    if(!entries.length) return '';
    const wanted = selections || {};
    const exact = entries.find(entry => {
      const options = entry.options || {};
      return Object.entries(wanted).every(([name,value]) => {
        if(name === 'Delivery' || !value) return true;
        return String(options[name] || '').toLowerCase() === String(value).toLowerCase();
      });
    });
    if(exact) return exact.id;
    if(entries.length === 1) return entries[0].id;
    return '';
  }

  function checkoutUrlForItems(items){
    if(items.some(storeItemUnavailable))return '';
    const valid = items.filter(item => item.variantId);
    if(!valid.length) return '';
    const lines = valid.map(item => cleanId(item.variantId) + ':' + Math.max(1, Number(item.qty || 1) || 1)).join(',');
    const codes = activeDiscountCodes(valid);
    const discount = codes.length ? '?discount=' + codes.map(encodeURIComponent).join(',') : '';
    const url = new URL('https://' + SHOPIFY_HOST + '/cart/' + lines + discount);
    if(valid.some(item=>item.options?.Delivery==='3 Days'))url.searchParams.set('attributes[Delivery]', '3 Days');
    return url.href;
  }

  function navigateNoReferrer(url){
    if(!url) return;
    ensureNoReferrer();
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_self';
    anchor.rel = 'noreferrer noopener';
    anchor.referrerPolicy = 'no-referrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  function readCart(){
    try{
      const data = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(data) ? data : [];
    }catch(error){
      return [];
    }
  }

  function writeCart(items){
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    renderCart();
  }

  function edgeMediaUrl(value){
    return typeof value === 'string' && value.startsWith(R2_PUBLIC) ? '/media/' + value.slice(R2_PUBLIC.length) : value;
  }

  function normaliseProduct(product){
    const images = (Array.isArray(product && product.images) ? product.images.filter(Boolean) : (Array.isArray(product && product.imgs) ? product.imgs.filter(Boolean) : [])).map(edgeMediaUrl);
    const first = images[0] || edgeMediaUrl(product && (product.image || product.img) || '');
    if(!images.length && first) images.push(first);
    const checkoutLinks = product && product.checkoutLinks || {};
    const shopifyLink = product && (product.shopifyLink || (checkoutLinks.shopify && checkoutLinks.shopify.url) || (isShopifyProductUrl(product.link) ? product.link : '')) || '';
    const wixLink = product && (product.wixLink || (checkoutLinks.wix && checkoutLinks.wix.url) || (!isShopifyProductUrl(product.link) ? product.link : '')) || '';
    return Object.assign({}, product, {
      id: productId(product),
      dbId: productId(product),
      name: product && (product.name || product.n) || 'ESNTLS Item',
      n: product && (product.name || product.n) || 'ESNTLS Item',
      image: first,
      img: first,
      images,
      imgs: images,
      category: product && (product.category || product.cat) || '',
      cat: product && (product.category || product.cat) || '',
      sizes: product && (product.sizes || product.availableSizes) || [],
      variationName: product && (product.variationName || product.variantOptionName || product.optionName) || '',
      variationValues: product && (product.variationValues || product.variants || product.variantValues) || [],
      shopifyVariants: product && (product.shopifyVariants || product.variantIds || product.variantsMap) || null,
      shopifyVariantId: product && (product.shopifyVariantId || product.variantId || product.defaultVariantId) || '',
      shopifyLink,
      wixLink,
      link: shopifyLink || wixLink || product && product.link || '',
      timedSale: product && product.timedSale || null,
      originalPrice: product && product.originalPrice || ''
    });
  }

  async function loadCatalogue(){
    if(cataloguePromise) return cataloguePromise;
    cataloguePromise = fetch(PRODUCT_FEED_URL + '?t=' + Date.now(), {cache:'no-store'})
      .then(response => response.ok ? response.json() : [])
      .then(data => {
        const list = Array.isArray(data) ? data : (Array.isArray(data.products) ? data.products : []);
        return list
          .filter(product => product && product.active !== false && product.archived !== true && product.hidden !== true)
          .map(product => effectiveProductPrice(normaliseProduct(product)));
      })
      .catch(() => []);
    return cataloguePromise;
  }

  function findCatalogueProduct(item, catalogue){
    const id = productId(item);
    const byId = catalogue.find(product => productId(product) === id);
    if(byId) return byId;
    const fallback = String(item && item.fallbackUrl || '');
    if(!fallback) return null;
    return catalogue.find(product => {
      const links = [product.link, product.shopifyLink, product.wixLink, product.shopifyPlaceholder && product.shopifyPlaceholder.shopifyUrl].filter(Boolean).map(String);
      return links.includes(fallback);
    }) || null;
  }

  async function repairSavedCart(){
    if(repairPromise) return repairPromise;
    repairPromise = (async () => {
      const cart = readCart();
      if(!cart.some(item => !item.variantId)) return cart;
      const catalogue = await loadCatalogue();
      let changed = false;
      const repaired = cart.map(item => {
        if(item.variantId) return item;
        const product = findCatalogueProduct(item, catalogue);
        if(!product) return item;
        const variantId = selectedVariantId(product, item.options || {});
        if(!variantId) return item;
        changed = true;
        return Object.assign({}, item, {
          name: item.name || product.name || product.n,
          price: item.price || product.price,
          image: item.image || product.image || product.img,
          variantId,
          fallbackUrl: product.shopifyLink || product.link || item.fallbackUrl
        });
      });
      if(changed) localStorage.setItem(CART_KEY, JSON.stringify(repaired));
      return changed ? repaired : cart;
    })().finally(() => {
      repairPromise = null;
    });
    return repairPromise;
  }

  function sameLine(a,b){
    return String(a.productId) === String(b.productId) &&
      String(a.variantId || '') === String(b.variantId || '') &&
      JSON.stringify(a.options || {}) === JSON.stringify(b.options || {});
  }

  function buildLine(product, selections, qty){
    if(isOrangeUK9Product(product)&&String((selections||{}).Size||'').replace(/\s/g,'').toUpperCase()!=='UK9')throw new Error('Only UK 9 is available for this item.');
    product=applyStoreAvailability(product);
    if(storeItemUnavailable(product))throw new Error('This item is currently out of stock.');
    product = effectiveProductPrice(product);
    const options = selections || {};
    const sourceLink = product && (product.shopifyLink || product.link || product.wixLink || '');
    return {
      productId: productId(product),
      name: product && (product.name || product.n) || 'ESNTLS Item',
      price: product && product.price || '',
      image: product && (product.image || product.img || (product.images && product.images[0]) || (product.imgs && product.imgs[0])) || '',
      options,
      variantId: selectedVariantId(product, options),
      fallbackUrl: sourceLink,
      brand: product && product.brand || '',
      standardDelivery: Boolean(product && product.standardDelivery),
      deliveryConfigured:Boolean(product&&product.deliveryConfigured),
      delivery:product&&product.delivery||'',
      qty: Math.max(1, Number(qty || 1) || 1)
    };
  }

  function add(product, selections, qty){
    if(storeItemUnavailable(product)){alert('This item is currently out of stock. Follow the channel for restock updates.');return null;}
    const line = buildLine(product, selections, qty);
    const cart = readCart();
    const existing = cart.find(item => sameLine(item,line));
    if(existing) existing.qty += line.qty;
    else cart.push(line);
    writeCart(cart);
    openCart();
    return line;
  }

  function addBundle(entries, bundleType){
    const isB22 = String(bundleType || '').toLowerCase() === 'b22';
    const eligibleIds = isB22 ? B22_PRODUCT_IDS : B30_PRODUCT_IDS;
    const label = isB22 ? 'B22' : 'B30';
    const lines = (entries || []).map(entry => buildLine(entry.product, entry.selections, 1));
    if(lines.length !== 2 || lines.some(line => !line.variantId)){
      throw new Error('Choose a colour and size for both ' + label + 's.');
    }
    if(lines.some(line => !eligibleIds.has(String(line.productId)))){
      throw new Error('This offer is only available on ' + label + ' products.');
    }
    const cart = readCart();
    lines.forEach(line => {
      line.bundleOffer = isB22 ? 'b22-pair' : 'b30-pair';
      const existing = cart.find(item => sameLine(item,line));
      if(existing) existing.qty += 1;
      else cart.push(line);
    });
    writeCart(cart);
    openCart();
    return lines;
  }

  async function checkout(items){
    let cart = items || readCart();
    if(cart.some(item => !item.variantId)) cart = await repairSavedCart();
    if(cart.some(storeItemUnavailable)){alert('Some items in your cart are now out of stock. Remove them before checkout.');return false;}
    const deliveryTypes=new Set(cart.map(item=>item.options&&item.options.Delivery).filter(Boolean));
    if(deliveryTypes.size>1){alert('Please check out items with different delivery times separately.');return false;}
    const url = checkoutUrlForItems(cart);
    if(url){
      navigateNoReferrer(url);
      return;
    }
    if(cart.length === 1 && cart[0].fallbackUrl){
      navigateNoReferrer(cart[0].fallbackUrl);
      return;
    }
    alert('This cart needs Shopify variant IDs before it can be sent to checkout.');
  }

  async function checkoutSingle(product, selections, qty){
    const quantity = Math.max(1, Math.min(99, Number(qty) || 1));
    if(isOrangeUK9Product(product)&&String((selections||{}).Size||'').replace(/\s/g,'').toUpperCase()!=='UK9'){alert('Only UK 9 is available for this item.');return false;}
    if(storeItemUnavailable(product)){alert('This item is currently out of stock.');return false;}
    let variantId = selectedVariantId(product, selections || {});
    if(!variantId){
      const catalogue = await loadCatalogue();
      const fresh = findCatalogueProduct({id:productId(product), fallbackUrl:product && (product.shopifyLink || product.link || '')}, catalogue);
      if(fresh) variantId = selectedVariantId(fresh, selections || {});
    }
    if(variantId){
      const url = new URL('https://' + SHOPIFY_HOST + '/cart/' + cleanId(variantId) + ':' + quantity);
      if(selections?.Delivery==='3 Days')url.searchParams.set('attributes[Delivery]', '3 Days');
      navigateNoReferrer(url.href);
      return true;
    }
    const fallback = product && (product.shopifyLink || product.link || product.wixLink || '');
    if(fallback){
      navigateNoReferrer(fallback);
      return true;
    }
    return false;
  }

  function setQty(index, qty){
    const cart = readCart();
    if(!cart[index]) return;
    const next = Math.max(1, Number(qty || 1) || 1);
    cart[index].qty = next;
    writeCart(cart);
  }

  function remove(index){
    const cart = readCart();
    cart.splice(index,1);
    writeCart(cart);
  }

  function count(){
    return readCart().reduce((sum,item) => sum + (Number(item.qty) || 1), 0);
  }

  function moneyToNumber(value){
    const match = String(value || '').match(/[\d.]+/);
    return match ? Number(match[0]) : 0;
  }

  function b30Quantity(items){
    return items.reduce((sum,item) => {
      const eligible = B30_PRODUCT_IDS.has(String(item.productId)) || String(item.brand || '').toLowerCase() === 'b30';
      return sum + (eligible ? Math.max(1, Number(item.qty) || 1) : 0);
    }, 0);
  }

  function b22Quantity(items){
    return items.reduce((sum,item) => {
      const eligible = B22_PRODUCT_IDS.has(String(item.productId)) || String(item.brand || '').toLowerCase() === 'b22';
      return sum + (eligible ? Math.max(1, Number(item.qty) || 1) : 0);
    }, 0);
  }

  function isAirPro(item){
    return AIR_PRO_PRODUCT_IDS.has(String(item.productId)) || /\bair\s*pro\b/i.test(String(item.name || ''));
  }

  function airProQuantity(items){
    return items.reduce((sum,item) => sum + (isAirPro(item) ? Math.max(1, Number(item.qty) || 1) : 0), 0);
  }

  function hasNonAirProItem(items){
    return items.some(item => !isAirPro(item) && Math.max(1, Number(item.qty) || 1) > 0);
  }

  function activeBundleOffer(items){
    if(b22Quantity(items) >= 2){
      return {code:B22_BUNDLE_CODE, discount:B22_BUNDLE_DISCOUNT, label:'B22 pair saving', note:'Any 2 B22s for £229.99 applied at Shopify checkout'};
    }
    if(b30Quantity(items) >= 2){
      return {code:B30_BUNDLE_CODE, discount:B30_BUNDLE_DISCOUNT, label:'B30 pair saving', note:'Any 2 B30s for £179.99 applied at Shopify checkout'};
    }
    return null;
  }

  function activeAirProOffer(items){
    const qty = airProQuantity(items);
    if(qty < 1 || !hasNonAirProItem(items)) return null;
    return {
      code:AIR_PRO_ADDON_CODE,
      discount:AIR_PRO_ADDON_DISCOUNT,
      label:'Air Pro add-on saving',
      note:'Air Pro for £24.99 with any item applied at Shopify checkout'
    };
  }

  function boxingDayActive(){
    const now = Date.now();
    return now >= BOXING_DAY.start && now < BOXING_DAY.end;
  }

  function cartSubtotal(items){
    return items.reduce((sum,item) => sum + moneyToNumber(item.price) * (Number(item.qty) || 1), 0);
  }

  // Shopify does not combine BOXINGDAY15 with the other codes, so the cart uses whichever saves more.
  function activeOffers(items){
    const offers = [activeBundleOffer(items), activeAirProOffer(items)].filter(Boolean);
    if(!boxingDayActive() || cartSubtotal(items) < BOXING_DAY.minimum) return offers;
    if(offers.reduce((sum,offer) => sum + offer.discount, 0) >= BOXING_DAY.discount) return offers;
    return [{code:BOXING_DAY.code, discount:BOXING_DAY.discount, label:'Boxing Day saving', note:BOXING_DAY.code + ' applied at Shopify checkout'}];
  }

  function boxingDayNudgeHTML(items){
    const subtotal = cartSubtotal(items);
    if(!boxingDayActive() || subtotal <= 0 || subtotal >= BOXING_DAY.minimum) return '';
    const left = (BOXING_DAY.minimum - subtotal).toFixed(2);
    return '<div class="esntls-cart-nudge"><strong>Add £' + left + ' more to get £' + BOXING_DAY.discount + ' off</strong>' +
      '<div class="esntls-cart-nudge-bar"><i style="width:' + Math.round(subtotal / BOXING_DAY.minimum * 100) + '%"></i></div></div>';
  }

  function activeDiscountCodes(items){
    return activeOffers(items).map(offer => offer.code);
  }

  function wyndhamSaving(item){
    const now = Date.now();
    const id = productId(item).replace(/^fast-/, '');
    return (id === '23' || id === '24') && now >= Date.UTC(2026,10,27) && now < Date.UTC(2026,10,30) ? 20 : 0;
  }

  function wyndhamDisplayPrice(item, price){
    const saving = wyndhamSaving(item);
    if (!saving || !/^£?\d+(\.\d{1,2})?$/.test(String(price))) return price;
    return '£' + Math.max(0, moneyToNumber(price) - saving).toFixed(2);
  }

  function cartPricing(items){
    const subtotal = cartSubtotal(items);
    let offers = activeOffers(items);
    const saving = items.reduce((sum,item) => sum + wyndhamSaving(item) * (Number(item.qty) || 1), 0);
    if (saving > offers.reduce((sum,offer) => sum + offer.discount, 0)) {
      offers = [{label:'Black Friday Wyndham saving', discount:saving, note:'£20 off each Wyndham parka at checkout'}];
    }
    const discount = offers.reduce((sum,offer) => sum + offer.discount, 0);
    return {subtotal, discount, offers, total:Math.max(0, subtotal-discount)};
  }

  function deliveryEstimate(method, now=new Date()){
    const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(now);
    const fields=Object.fromEntries(parts.map(part=>[part.type,part.value]));
    const today=new Date(Date.UTC(Number(fields.year),Number(fields.month)-1,Number(fields.day)));
    const add=count=>{const next=new Date(today.getTime());next.setUTCDate(next.getUTCDate()+count);return next;};
    const format=(day,weekday)=>new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday,day:'numeric',month:'short'}).format(day);
    if(method==='3 Days'){
      const arrival=add(3);
      if(arrival.getUTCDay()===0)arrival.setUTCDate(arrival.getUTCDate()+1);
      return 'Estimated delivery '+format(arrival,'long');
    }
    if(method==='7-14 Days')return 'Estimated delivery '+format(add(7),'short')+' – '+format(add(14),'short');
    return '';
  }

  function renderCart(){
    ensureShell();
    const items = readCart();
    if(items.some(item => !item.variantId)){
      repairSavedCart().then(repaired => {
        if(repaired.some(item => item.variantId) && repaired.some((item,index) => item.variantId !== (items[index] && items[index].variantId))) renderCart();
      });
    }
    const bubble = document.getElementById('esntlsCartCount');
    if(bubble) bubble.textContent = String(count());
    const body = document.getElementById('esntlsCartBody');
    const footer = document.getElementById('esntlsCartFooter');
    if(!body || !footer) return;
    if(!items.length){
      body.innerHTML = '<div class="esntls-cart-empty">Your cart is empty.</div>';
      footer.innerHTML = '';
      return;
    }
    body.innerHTML = items.map((item,index) => {
      const optionText = Object.entries(item.options || {}).filter(([,value]) => value).map(([name,value]) => escapeHTML(name + ': ' + value) + (name==='Delivery'&&deliveryEstimate(value)?' · '+escapeHTML(deliveryEstimate(value)):'')).join(' / ');
      return '<div class="esntls-cart-line">' +
        '<img loading="lazy" decoding="async" src="' + escapeHTML(/^\/media\/[^?#]+\.(?:jpe?g|png|webp)$/i.test(item.image || '') ? item.image + '?w=160' : item.image) + '" alt="' + escapeHTML(item.name) + '">' +
        '<div class="esntls-cart-line-info">' +
        '<strong>' + escapeHTML(item.name) + '</strong>' +
        (optionText ? '<span>' + optionText + '</span>' : '') +
        (storeItemUnavailable(item)?'<em>Out of stock — remove this item to continue.</em>':'') +
        (!item.variantId ? '<em>Checkout details loading. If this stays, remove and re-add this item.</em>' : '') +
        '<b>' + escapeHTML(displayPrice(item.price)) + '</b>' +
        '<div class="esntls-cart-qty"><button type="button" onclick="EsntlsCart.setQty(' + index + ',' + (Number(item.qty || 1)-1) + ')">-</button><input value="' + escapeHTML(item.qty || 1) + '" inputmode="numeric" onchange="EsntlsCart.setQty(' + index + ',this.value)"><button type="button" onclick="EsntlsCart.setQty(' + index + ',' + (Number(item.qty || 1)+1) + ')">+</button></div>' +
        '</div>' +
        '<button class="esntls-cart-remove" type="button" onclick="EsntlsCart.remove(' + index + ')" aria-label="Remove item">x</button>' +
        '</div>';
    }).join('');
    const pricing = cartPricing(items);
    footer.innerHTML = boxingDayNudgeHTML(items) + pricing.offers.map(offer => '<div class="esntls-cart-saving"><span>' + escapeHTML(offer.label) + '</span><strong>-£' + offer.discount.toFixed(2) + '</strong></div>').join('') +
      '<div class="esntls-cart-total"><span>Total</span><strong>£' + pricing.total.toFixed(2) + '</strong></div>' +
      (pricing.offers.length ? '<div class="esntls-cart-promo-note">' + escapeHTML(pricing.offers.map(offer => offer.note).join(' · ')) + '</div>' : '') +
      '<button class="esntls-cart-checkout" type="button"'+(items.some(storeItemUnavailable)?' disabled aria-disabled="true"':'')+' onclick="EsntlsCart.checkout()">'+(items.some(storeItemUnavailable)?'Remove out-of-stock items':'Checkout')+'</button>' +
      '<button class="esntls-cart-continue" type="button" onclick="EsntlsCart.closeCart()">Keep shopping</button>';
  }

  function openCart(){
    ensureShell();
    renderCart();
    document.getElementById('esntlsCartDrawer').classList.add('open');
    document.getElementById('esntlsCartOverlay').classList.add('open');
  }

  function closeCart(){
    const drawer = document.getElementById('esntlsCartDrawer');
    const overlay = document.getElementById('esntlsCartOverlay');
    if(drawer) drawer.classList.remove('open');
    if(overlay) overlay.classList.remove('open');
  }

  function ensureShell(){
    ensureNoReferrer();
    if(document.getElementById('esntlsCartStyle')) return;
    const style = document.createElement('style');
    style.id = 'esntlsCartStyle';
    style.textContent = `
      .esntls-cart-fab{position:fixed;right:14px;top:76px;z-index:180;align-items:center;background:#111;border:1px solid rgba(255,255,255,.16);border-radius:999px;box-shadow:0 10px 24px rgba(0,0,0,.18);color:#fff;cursor:pointer;display:flex;font-family:'DM Sans',sans-serif;font-size:12px;font-weight:800;gap:8px;min-height:42px;padding:10px 14px}
      .esntls-cart-fab span{align-items:center;background:#00C853;border-radius:999px;color:#fff;display:flex;font-size:11px;height:22px;justify-content:center;min-width:22px;padding:0 6px}
      .esntls-cart-overlay{position:fixed;inset:0;background:rgba(0,0,0,.45);backdrop-filter:blur(6px);display:none;z-index:850}
      .esntls-cart-overlay.open{display:block}
      .esntls-cart-drawer{background:#fff;bottom:0;box-shadow:-18px 0 48px rgba(0,0,0,.18);display:flex;flex-direction:column;max-width:420px;position:fixed;right:0;top:0;transform:translateX(105%);transition:transform .24s cubic-bezier(.22,1,.36,1);width:100%;z-index:860}
      .esntls-cart-drawer.open{transform:translateX(0)}
      .esntls-cart-head{align-items:center;border-bottom:1px solid #eee;display:flex;justify-content:space-between;padding:18px}
      .esntls-cart-head strong{font-family:'Bebas Neue','DM Sans',sans-serif;font-size:26px;font-weight:400;letter-spacing:1px}
      .esntls-cart-head button,.esntls-cart-remove{background:#f4f4f4;border:0;border-radius:999px;color:#111;cursor:pointer;font-weight:800;height:36px;width:36px}
      .esntls-cart-body{flex:1;overflow:auto;padding:12px 14px}
      .esntls-cart-empty{color:#777;font-size:13px;font-weight:700;padding:38px 12px;text-align:center}
      .esntls-cart-line{border-bottom:1px solid #eee;display:grid;gap:11px;grid-template-columns:72px 1fr 36px;padding:12px 0}
      .esntls-cart-line img{aspect-ratio:4/5;background:#f4f4f4;border-radius:10px;height:auto;object-fit:cover;width:72px}
      .esntls-cart-line-info strong{display:block;font-size:13px;line-height:1.3}
      .esntls-cart-line-info span,.esntls-cart-line-info em{color:#777;display:block;font-size:11px;font-style:normal;font-weight:700;margin-top:4px}
      .esntls-cart-line-info em{color:#d26a00}
      .esntls-cart-line-info b{display:block;font-size:12px;margin-top:6px}
      .esntls-cart-qty{align-items:center;display:flex;gap:6px;margin-top:8px}
      .esntls-cart-qty button{background:#f1f1f1;border:0;border-radius:999px;cursor:pointer;font-weight:900;height:30px;width:30px}
      .esntls-cart-qty input{border:1px solid #e3e3e3;border-radius:999px;font-size:12px;font-weight:800;height:30px;text-align:center;width:44px}
      .esntls-cart-footer{border-top:1px solid #eee;padding:14px}
      .esntls-cart-saving{align-items:center;background:#edfff4;border-radius:10px;color:#008d3a;display:flex;font-size:12px;font-weight:800;justify-content:space-between;margin-bottom:8px;padding:9px 11px}
      .esntls-cart-nudge{background:#b3121f;border-radius:10px;color:#fff;font-size:14px;margin-bottom:10px;padding:11px 12px 12px;text-align:center}
      .esntls-cart-nudge-bar{background:rgba(255,255,255,.3);border-radius:999px;height:6px;margin-top:8px;overflow:hidden}
      .esntls-cart-nudge-bar i{background:#ffd978;border-radius:999px;display:block;height:100%}
      .esntls-cart-total{align-items:center;display:flex;font-size:13px;justify-content:space-between;margin-bottom:10px}
      .esntls-cart-total strong{font-size:18px}
      .esntls-cart-promo-note{color:#666;font-size:10px;font-weight:700;line-height:1.4;margin:-3px 0 10px;text-align:center}
      .esntls-cart-checkout{background:#00C853;border:0;border-radius:999px;color:#fff;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:900;min-height:52px;width:100%}
      .esntls-cart-continue{background:#fff;border:1.5px solid #e5e5e5;border-radius:999px;color:#111;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:12px;font-weight:800;margin-top:9px;min-height:44px;width:100%}
      @media(max-width:819px){.esntls-cart-fab{top:auto;bottom:82px;right:14px}.esntls-cart-drawer{max-width:none}}
    `;
    document.head.appendChild(style);
    const button = document.createElement('button');
    button.className = 'esntls-cart-fab';
    button.type = 'button';
    button.setAttribute('onclick','EsntlsCart.openCart()');
    button.setAttribute('aria-label','Open cart');
    button.innerHTML = 'Cart <span id="esntlsCartCount">0</span>';
    const overlay = document.createElement('div');
    overlay.id = 'esntlsCartOverlay';
    overlay.className = 'esntls-cart-overlay';
    overlay.setAttribute('onclick','EsntlsCart.closeCart()');
    const drawer = document.createElement('aside');
    drawer.id = 'esntlsCartDrawer';
    drawer.className = 'esntls-cart-drawer';
    drawer.setAttribute('aria-label','Shopping cart');
    drawer.innerHTML = '<div class="esntls-cart-head"><strong>Your Cart</strong><button type="button" onclick="EsntlsCart.closeCart()" aria-label="Close cart">x</button></div><div id="esntlsCartBody" class="esntls-cart-body"></div><div id="esntlsCartFooter" class="esntls-cart-footer"></div>';
    document.body.appendChild(button);
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);
  }

  const B22_B30_EU_SIZES = {'UK 6':'40','UK 7':'41','UK 8':'42','UK 9':'43','UK 10':'44','UK 11':'45','UK 12':'46'};
  function euSizeHTML(product, optionName, value){
    const eu = optionName === 'Size' && /^\s*B(?:22|30)\b/i.test(product && product.name || '') && B22_B30_EU_SIZES[value];
    return eu ? ' <small>EU ' + eu + '</small>' : '';
  }

  function optionPickerHTML(product, prefix){
    const defs = optionDefinitions(product);
    if(!defs.length) return '';
    return '<div class="esntls-option-panel" data-cart-options="' + escapeHTML(prefix) + '">' + defs.map((def,index) => (
      '<div class="esntls-option-group"><div class="esntls-option-label">' + escapeHTML(def.name) + '</div><div class="esntls-option-grid">' +
      def.values.map((value,valueIndex) => '<label><input type="radio" name="' + escapeHTML(prefix + '_' + index) + '" value="' + escapeHTML(value) + '"' + (valueIndex === 0 ? ' checked' : '') + ' data-option-name="' + escapeHTML(def.name) + '"><span>' + escapeHTML(value) + euSizeHTML(product, def.name, value) + '</span></label>').join('') +
      '</div></div>'
    )).join('') + '</div>';
  }

  function selectedOptionsFrom(prefix){
    const values = {};
    document.querySelectorAll('[data-cart-options="' + prefix + '"] input[type="radio"]:checked').forEach(input => {
      values[input.dataset.optionName] = input.value;
    });
    return values;
  }

  window.EsntlsCart = {
    boxingDayActive,
    hasThreeDayDelivery,
    isSizeUpFootwear,
    withStandardFootwearSizes,
    wyndhamSaving,
    wyndhamDisplayPrice,
    optionDefinitions,
    add,
    addBundle,
    checkout,
    checkoutSingle,
    closeCart,
    openCart,
    optionPickerHTML,
    selectedOptionsFrom,
    selectedVariantId,
    setQty,
    remove,
    renderCart,
    navigateNoReferrer
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderCart);
  else renderCart();
})();


