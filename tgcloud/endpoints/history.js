import {kv} from 'sdk'
import {yclients} from '../lib/edge.js'
import {history} from '../lib/history.js'
export default async function(_,ctx){
 return history(ctx.initData.user.id,kv,yclients)
}
