const orderDialog = $('#article-order')
const orderForm = $('#article-order-form')
const orderItems = $('#article-order-items')
const orderStatus = $('#article-order-status')
const resetOrder = $('#reset-article-order')
const cancelOrder = $('#cancel-article-order')
const saveOrder = $('#save-article-order')
let orderSnapshot, orderSlugs, useNewest, orderBusy = false

function drawArticleOrder(focusSlug, direction) {
  const articlesBySlug = new Map(orderSnapshot.articles.map(article=>[article.slug,article]))
  const counts = Object.fromEntries(Object.keys(portfolioAdmin.locales).map(code=>[code,0]))
  let focusNext
  orderItems.replaceChildren()
  orderSlugs.forEach((slug,index)=>{
    const article = articlesBySlug.get(slug)
    const row = el('li')
    const cover = el('img')
    cover.src = new URL(article.image,portfolioAdmin.site)
    cover.alt = ''
    cover.loading = 'lazy'
    const details = el('div')
    details.append(el('strong',article.title))
    const editions = el('div',undefined,'locales')
    for (const lang of Object.keys(article.titles)) {
      const onHome = ++counts[lang]<=3
      editions.append(el('span',lang.toUpperCase()+(onHome?' homepage':''),onHome?'home-order-badge':''))
    }
    details.append(editions)
    const controls = el('div',undefined,'article-actions')
    for (const step of [-1,1]) {
      const word = step<0?'up':'down'
      const move = action(step<0?'↑':'↓',()=>{
        const next = index+step
        orderSlugs[index]=orderSlugs[next]
        orderSlugs[next]=slug
        useNewest = false
        drawArticleOrder(slug,step)
        orderStatus.textContent = article.title+' moved to position '+(next+1)+'.'
      })
      move.disabled = orderBusy || index+step<0 || index+step>=orderSlugs.length
      move.title = 'Move '+word
      move.setAttribute('aria-label','Move '+article.title+' '+word)
      controls.append(move)
      if (slug===focusSlug && !move.disabled && (!focusNext || step===direction)) focusNext=move
    }
    row.append(el('span',index+1, 'order-position'),cover,details,controls)
    orderItems.append(row)
  })
  let mode = useNewest
    ? 'Newest first. Move an article to set a custom order.'
    : 'Custom order. New articles appear below the articles you arrange.'
  if (!orderSlugs.length) mode = 'Publish an article to start ordering.'
  if (orderSlugs.length===1 && useNewest) mode = 'Publish another article to change the order.'
  $('#article-order-mode').textContent = mode
  const unchanged = useNewest ? !orderSnapshot.custom :
    orderSnapshot.custom && orderSnapshot.articles.every((article,index)=>article.slug===orderSlugs[index])
  resetOrder.disabled = orderBusy || useNewest
  saveOrder.disabled = orderBusy || unchanged || !orderSlugs.length
  cancelOrder.disabled = orderBusy
  focusNext?.focus()
}

$('#open-article-order').onclick = async event=>{
  const button=event.currentTarget
  button.disabled=true
  try {
    orderSnapshot=await request('article-order')
    orderSlugs=orderSnapshot.articles.map(article=>article.slug)
    useNewest=!orderSnapshot.custom
    adminStatus.textContent=''
    orderStatus.textContent=''
    drawArticleOrder()
    orderDialog.showModal()
  } catch(error) { fail(error) }
  finally { button.disabled=false }
}
resetOrder.onclick = ()=>{
  orderSlugs=[...orderSnapshot.newest]
  useNewest=true
  drawArticleOrder()
  const focusTarget=saveOrder.disabled?cancelOrder:saveOrder
  focusTarget.focus()
  orderStatus.textContent='Newest first selected.'
}
cancelOrder.onclick = ()=>orderDialog.close()
orderDialog.oncancel = event=>{ if(orderBusy) event.preventDefault() }
orderForm.onsubmit = async event=>{
  event.preventDefault()
  if (orderBusy || saveOrder.disabled) return
  orderBusy=true
  drawArticleOrder()
  orderStatus.textContent='Publishing order…'
  try {
    const result=await request('article-order',{order:useNewest?null:orderSlugs,revision:orderSnapshot.revision})
    orderDialog.close()
    adminStatus.textContent=result.commit
      ? 'Order saved. Production is deploying the homepages and blog pages.'
      : 'This order is already saved.'
  } catch(error) {
    if (session) orderStatus.textContent=error.message
    else orderDialog.close()
  } finally {
    orderBusy=false
    drawArticleOrder()
    if (orderDialog.open) saveOrder.focus()
  }
}
