import { useEffect, useMemo, useState } from 'react'
import logo from './assets/tfh-logo.png'
import restaurantImage from './assets/tfh-restaurant.png'
import './App.css'

const SHEET_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vRQ49-iBLlmal2uUhhxONs5jE6v3Y6t1GLFXicaqXL67p8cGAVPSYBxa0_5AIKs5KtnCgIzYazVydva/pub?gid=1351945357&single=true&output=csv'

// CSV data ko rows mein convert karta hai
function parseCSV(text) {
  const rows = []
  let row = []
  let cell = ''
  let insideQuotes = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const next = text[i + 1]

    if (char === '"' && insideQuotes && next === '"') {
      cell += '"'
      i++
    } else if (char === '"') {
      insideQuotes = !insideQuotes
    } else if (char === ',' && !insideQuotes) {
      row.push(cell.trim())
      cell = ''
    } else if ((char === '\n' || char === '\r') && !insideQuotes) {
      if (char === '\r' && next === '\n') i++
      row.push(cell.trim())
      if (row.some(value => value !== '')) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }

  row.push(cell.trim())
  if (row.some(value => value !== '')) rows.push(row)

  const headers = rows.shift()?.map(header =>
    header.replace(/^\uFEFF/, '').trim().toLowerCase()
  ) || []

  return rows.map(values =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] || '']))
  )
}

function App() {
  const [menu, setMenu] = useState([])
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Google Sheets se menu data load karna
  async function loadMenu() {
    try {
      const response = await fetch(SHEET_URL)

      if (!response.ok) {
        throw new Error('Menu data load nahi ho paaya.')
      }

      const csvText = await response.text()
      const data = parseCSV(csvText)

      setMenu(data)
      setError('')
    } catch (err) {
      setError('Menu load nahi ho raha. Internet connection check karein.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMenu()

    const interval = setInterval(loadMenu, 60000)

    return () => clearInterval(interval)
  }, [])

  // Sheet se available categories nikalna
  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(
      menu.map(item => item.category).filter(Boolean)
    )]

    return ['All', ...uniqueCategories]
  }, [menu])

  // Search aur category filter
  const filteredMenu = menu.filter(item => {
    const matchesCategory =
      category === 'All' || item.category === category

    const matchesSearch =
      item.name?.toLowerCase().includes(search.toLowerCase())

    return matchesCategory && matchesSearch
  })

  function isAvailable(value) {
    return ['true', 'yes', '1', 'available'].includes(
      String(value).trim().toLowerCase()
    )
  }

  return (
    <div className="app">
      <header className="navbar">
        <a href="#" className="brand">
          <img src={logo} alt="The Food House Logo" className="restaurant-logo" />
          <span>THE FOOD HOUSE</span>
        </a>
        <span className="menu-label">DIGITAL MENU</span>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-content">
            <p className="eyebrow">GOOD FOOD. GOOD MOOD.</p>
            <h1>Discover Our <span>Menu</span></h1>
            <p className="hero-description">
              Freshly prepared, beautifully served.
              Find your next favourite dish.
            </p>
            <a href="#menu" className="explore-btn">
              Explore Menu <span>↓</span>
            </a>
          </div>
          <div className="hero-image">
            <img src={restaurantImage} alt="The Food House Restaurant"/>
          </div>
         </section>

        <section className="menu-section" id="menu">
          <div className="section-heading">
            <div>
              <p className="eyebrow">MADE WITH LOVE</p>
              <h2>Our <span>Menu</span></h2>
            </div>
            <span className="dish-count">
              {menu.length} ITEMS
            </span>
          </div>

          <div className="menu-controls">
            <input
              type="search"
              placeholder="Search your favourite dish..."
              value={search}
              onChange={event => setSearch(event.target.value)}
              className="search-input"
            />

            <div className="category-list">
              {categories.map(item => (
                <button
                  key={item}
                  className={`category-btn ${category === item ? 'active' : ''}`}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <p className="message">Loading delicious food...</p>
          )}

          {error && (
            <div className="message error-message">
              {error}
              <button onClick={loadMenu}>Try Again</button>
            </div>
          )}

          {!loading && !error && filteredMenu.length === 0 && (
            <p className="message">No dishes found.</p>
          )}

          <div className="food-grid">
            {filteredMenu.map((dish, index) => {
              const available = isAvailable(dish.available)

              return (
                <article className="food-card" key={dish.id || index}>
                  <div className="food-image">
                    {dish.image_url ? (
                      <img
                        src={dish.image_url}
                        alt={dish.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="image-placeholder">✦</div>
                    )}

                    <span className={`availability ${available ? 'available' : 'sold-out'}`}>
                      {available ? 'Available' : 'Sold Out'}
                    </span>
                  </div>

                  <div className="food-info">
                    <p className="food-category">{dish.category}</p>
                    <div className="food-title-row">
                      <h3>{dish.name}</h3>
                      <span className="food-price">₹{dish.price}</span>
                    </div>
                    <p className="food-description">
                      {dish.description}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="footer">
        <span className="brand-icon">✦</span>
        <p>THE FOOD HOUSE</p>
        <small>Good food brings people together.</small>
      </footer>
    </div>
  )
}

export default App