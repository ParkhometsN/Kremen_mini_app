import {api} from 'sdk'
export default async function(m){
 if(m.chat?.type!=='private'||!/^\/start(?:@kremen_barbershop_app)?(?:\s|$)/i.test(m.text))return
 await api.sendMessage({chat_id:m.chat.id,text:'KREMEN · Санкт-Петербург\n\nВыберите филиал, посмотрите работы мастеров, цены и свободное время.',reply_markup:{inline_keyboard:[[{text:'Открыть KREMEN',style:'primary',web_app:{url:'https://app8811346423.tgcloud.ai/'}}]]}})
}
