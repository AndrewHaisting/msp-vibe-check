import {reverseContact} from './reverse.mjs'
import {Workshop} from './shop.mjs'
import {makeMaterials} from './paint.mjs'
import {sign} from './front.mjs'
import {structure} from './structure.mjs'
import {exportAsset} from './export.mjs'

const shop=new Workshop()
const materials=await makeMaterials(shop)
await reverseContact(shop,materials)
sign(shop,materials)
await structure(shop,materials)
await exportAsset(shop.finish())
