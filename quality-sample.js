const header = '<meta name="viewport" content="width=device-width"><meta name="description" content="Shop the collection">'
export const sampleStart = 'https://store.example/'
export const samplePages = {
  '/': '<title>Northstar Store</title>'+header+'<main><h1>New arrivals</h1><img alt="Jacket"><a href="/shop">Shop</a><a href="/support">Help</a><a href="/cart">My cart</a><a href="/checkout">Checkout</a></main>',
  '/checkout':'<title>Checkout</title><meta name="viewport" content="width=device-width"><h1>Checkout</h1><form><input placeholder="Email"><input aria-label="City"></form>',
  '/cart':'<title>Your cart</title>'+header+'<main><h1>Your cart</h1><img><input aria-label="Quantity"></main>',
  '/shop':'<title>Shop</title><main><h1>Collection</h1><img alt="Coat"></main>',
  '/support':'<title>Help</title>'+header+'<main><p>Contact our team</p></main>',
}
