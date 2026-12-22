const text = value => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const image = value => typeof value === 'string' && value.startsWith('https://assets.yclients.com/') ? value : '';
export function normalizeCatalog(company, staff, book) {
  const services = (book.services || []).filter(s => s.active).map(s => ({id:s.id, title:text(s.title).replace(/\\/g,'').trim(), categoryId:s.category_id, priceMin:s.price_min, priceMax:s.price_max, description:text(s.comment), image:image(s.image || s.images?.[0]), duration:s.seance_length ? Math.round(s.seance_length/60) : null}));
  return {
    updatedAt:new Date().toISOString(),
    branch:{id:company.id,name:text(company.title),city:text(company.city),address:text(company.address),phone:text(company.phone),schedule:text(company.schedule),latitude:Number(company.coordinate_lat),longitude:Number(company.coordinate_lon),photos:(company.company_photos || []).map(image).filter(Boolean)},
    staff:staff.filter(s=>!s.fired&&!s.hidden).map(s=>({id:s.id,name:text(s.name),role:text(s.specialization),description:text(s.information),image:image(s.avatar_big||s.avatar),rating:s.show_rating?Number(s.rating):null,reviews:Number(s.comments_count)||0})),
    services,
    categories:(book.category||[]).filter(c=>services.some(s=>s.categoryId===c.id)).map(c=>({id:c.id,title:text(c.title)}))
  };
}
export async function fetchCatalog(branch=process.env.YCLIENTS_BRANCH_ID) {
  const token=process.env.YCLIENTS_PARTNER_TOKEN;
  if(!token || !/^\d+$/.test(branch||'')) throw new Error('Missing Yclients configuration');
  const read=async path=>{const response=await fetch(`https://api.yclients.com/api/v1/${path}/${branch}`,{headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.api.v2+json'},signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error(`Yclients returned ${response.status}`);const body=await response.json();if(!body.success)throw new Error('Yclients request failed');return body.data;};
  const [company,staff,book]=await Promise.all([read('company'),read('staff'),read('book_services')]);
  return normalizeCatalog(company,staff,book);
}
