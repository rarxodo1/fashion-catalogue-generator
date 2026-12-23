const regions = 'Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chhattisgarh|Goa|Gujarat|Haryana|Himachal Pradesh|Jharkhand|Karnataka|Kerala|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal|Andaman and Nicobar Islands|Chandigarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Jammu and Kashmir|Ladakh|Lakshadweep|Puducherry'.split('|')
const props = 'cane chair,glass vase,linen stool,olive tree,ceramic jug,oak bench,brass lantern,stone plinth,reed basket,wooden ladder,white orchid,round mirror,clay amphora,palm,teak console,blue bowl,marble cube,paper lamp,arched screen,wicker ottoman,book stack,yellow tulips,porcelain urn,bonsai,wall clock,canvas sling chair,rope pouf,iron railing,glass table,terracotta planter,bamboo blind,wooden trunk,dried grasses,stone fountain,peach roses,shell dish,linen curtains,pedestal fan,globe lamp,citrus tree,rattan swing,white lilies,painted cabinet,wood sculpture,ceramic bird,jute rug,monstera,bench cushion,abstract canvas,stone sphere,ceramic pears,pendant light,fig tree,wire stool,lavender bouquet,arched shelf,flower cart,stone trough,silver tray,cotton hammock,glass carafe,parasol,pink daisies,woven mat,clay pitcher,pine crate,lemon bowl,papyrus plant,wooden easel,mosaic table'.split(',')
const sets = 'studio,veranda,loft,courtyard,gallery,sunroom,terrace,alcove,atrium,reading room'.split(',')
const tones = 'ivory,pale sage,blush,powder blue,cream,light sand,pale lilac'.split(',')
const poses = 'arms relaxed,small step forward,one hand beside ear,weight on left foot,arms slightly away from sides,right heel raised,one hand behind back,feet together,one arm gently swinging,left toe pointed out'.split(',')
export function plan({count, sizes, audience, views, age}) {
  const labels = sizes.split(',').map(x=>x.trim()).filter(Boolean)
  if (![1,10,30,50,70].includes(count) || !['Women','Girls','Boys'].includes(audience) ||
      !['Front','Mixed'].includes(views) || (count!==1 && labels.length>count) ||
      !Number.isInteger(age) || age<3 || age>13) throw Error('Check batch, age and size labels.')
  return Array.from({length:count},(_,i)=>{
    const view = views==='Front' ? 'Front' : ['Front','Back','Side','Fabric detail','Front lifestyle'][i%5]
    const scene = tones[Math.floor(i/10)]+' '+sets[i%10]
    const years = audience==='Women'?18+i%28:age
    const model = audience==='Women'?'adult woman':audience==='Girls'?'girl':'boy'
    const size = labels[i%labels.length] || ''
    const casting = view==='Fabric detail'?'Macro photograph of fabric and stitching, no person':
      'One Indian '+model+', age '+years+', from '+regions[i%36]+', natural age-appropriate catalogue pose, '+poses[i%10]+', '+['relaxed posture','slight head tilt','chin level','shoulders gently lowered','head turned slightly left','head turned slightly right','upright posture'][Math.floor(i/10)]+'. '+view+' view, torso aligned to requested view, entire outfit and face when visible. Hair and hands clear of outfit.'
    return {view,scene,prop:props[i],size,casting}
  })
}
export function prompt(shot,notes) {
  return 'Create one photorealistic square Indian fashion catalogue photo. Use supplied photos as strict garment references. Preserve colour, texture, print scale and placement, cut, seams, stitching, neckline, sleeve length, slits and hem. Show all matching pieces together in outfit shots. Natural fit and drape. Neutral daylight, sharp product. No writing, watermarks or collage. '+shot.casting+' Light '+shot.scene+' with '+shot.prop+' in background clear of garment. '+(shot.size?'Fit label (never print): '+shot.size+'. ':'')+notes
}
