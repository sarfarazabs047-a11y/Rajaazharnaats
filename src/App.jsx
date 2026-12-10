import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowLeft, ArrowRight, Bell, BookOpen, Check, ChevronDown, Compass,
  Crosshair, ExternalLink, Globe2, Headphones, Heart, LocateFixed, MapPin, Menu,
  Moon, RotateCcw, Search, Sun, Volume2, X,
} from 'lucide-react';

const OFFICIAL = 'https://www.rajaazhar.com';
const KAABA = { latitude: 21.4225, longitude: 39.8262 };
const DEFAULT_LOCATION = { latitude: 24.8607, longitude: 67.0011, label: 'Karachi, Pakistan' };
const CITY_FALLBACKS = [
  { name: 'Karachi', country: 'Pakistan', latitude: 24.8607, longitude: 67.0011 },
  { name: 'Lahore', country: 'Pakistan', latitude: 31.5204, longitude: 74.3587 },
  { name: 'Islamabad', country: 'Pakistan', latitude: 33.6844, longitude: 73.0479 },
  { name: 'Makkah', country: 'Saudi Arabia', latitude: 21.3891, longitude: 39.8579 },
  { name: 'Madinah', country: 'Saudi Arabia', latitude: 24.4672, longitude: 39.6024 },
  { name: 'London', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 },
  { name: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006 },
];
const PRAYERS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const DHIKR = ['SubhanAllah', 'Alhamdulillah', 'Allahu Akbar', 'Durood Sharif', 'Custom'];
const TARGETS = [33, 99, 100, 0];
const HIJRI_PARTS_FORMATTER = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric', month: 'long', year: 'numeric',
});
const HIJRI_MONTH_FORMATTER = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  month: 'numeric',
});
const KALAMS = [
  { title: 'Jagah Ji Lagane Ki Dunya Nahi Hai', reflection: 'A reminder that the heart finds its truest home in remembrance of the beloved Prophet ﷺ.' },
  { title: 'Har Waqt Tasawwur Mein Madine Ki Gali Ho', reflection: 'A heartfelt longing for Madinah, carried in every breath and every prayer.' },
  { title: 'Kabe Ki Ronak', reflection: 'A luminous expression of love for the House of Allah and the sacred journey of faith.' },
  { title: 'Pukaro YA RASOOL ALLAH', reflection: 'A moving salutation filled with reverence, devotion, and love.' },
];
const REMINDERS = [
  { title: 'A remembrance for every moment', text: '“The words most beloved to Allah are four: SubhanAllah, Alhamdulillah, La ilaha illallah, and Allahu Akbar.”', source: 'Sahih Muslim 2137', tip: 'Take a quiet moment after each prayer to remember Allah.' },
  { title: 'The blessing of the Miswak', text: '“The miswak purifies the mouth and is pleasing to the Lord.”', source: 'Sunan an-Nasa’i 5', tip: 'The Prophet ﷺ encouraged using the miswak, especially before prayer.' },
  { title: 'A beautiful fragrance', text: 'The Messenger of Allah ﷺ loved pleasant fragrance and never refused a gift of perfume.', source: 'Sahih al-Bukhari 2582', tip: 'A little attar can make a simple sunnah part of your daily routine.' },
  { title: 'A blessed fruit', text: '“Whoever eats seven Ajwa dates in the morning will not be harmed by poison or magic that day.”', source: 'Sahih al-Bukhari 5445', tip: 'Enjoy dates mindfully and share the blessings of food with others.' },
];
const EVENTS = [
  { name: 'Ramadan begins', month: 9, day: 1 },
  { name: 'Eid-ul-Fitr', month: 10, day: 1 },
  { name: 'Eid-ul-Adha', month: 12, day: 10 },
  { name: 'Rabi-ul-Awwal', month: 3, day: 12 },
];

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? { ...fallback, ...JSON.parse(stored) } : fallback;
  } catch {
    return fallback;
  }
}

function readDarkMode() {
  try {
    return localStorage.getItem('rajaazhar-dark-mode') === 'true';
  } catch {
    return false;
  }
}

function readPrayerLocation() {
  try {
    const saved = JSON.parse(localStorage.getItem('rajaazhar-prayer-location') || 'null');
    if (Number.isFinite(saved?.latitude) && Number.isFinite(saved?.longitude)
      && saved.latitude >= -90 && saved.latitude <= 90
      && saved.longitude >= -180 && saved.longitude <= 180) {
      return {
        coordinates: { latitude: saved.latitude, longitude: saved.longitude },
        label: typeof saved.label === 'string' && saved.label ? saved.label : DEFAULT_LOCATION.label,
      };
    }
  } catch {
    // Use the default location when stored data is missing or invalid.
  }
  return {
    coordinates: { latitude: DEFAULT_LOCATION.latitude, longitude: DEFAULT_LOCATION.longitude },
    label: DEFAULT_LOCATION.label,
  };
}

function getHijriDate(date) {
  try {
    const parts = HIJRI_PARTS_FORMATTER.formatToParts(date);
    const numericMonth = HIJRI_MONTH_FORMATTER.format(date);
    return {
      day: Number(parts.find((part) => part.type === 'day')?.value),
      month: parts.find((part) => part.type === 'month')?.value || '',
      monthNumber: Number(numericMonth),
      year: parts.find((part) => part.type === 'year')?.value || '',
    };
  } catch {
    return null;
  }
}

function upcomingEvents() {
  const today = new Date();
  return EVENTS.map((event) => {
    let date = null;
    for (let offset = 0; offset <= 370; offset += 1) {
      const candidate = new Date(today);
      candidate.setDate(today.getDate() + offset);
      const hijri = getHijriDate(candidate);
      if (hijri && Number(hijri.day) === event.day && hijri.monthNumber === event.month) {
        date = candidate;
        break;
      }
    }
    return { ...event, date };
  }).sort((a, b) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity));
}

function formatTime(time) {
  const [hour, minute] = time.match(/\d{1,2}:\d{2}/)[0].split(':').map(Number);
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date);
}

function getBearing(latitude, longitude) {
  const lat1 = latitude * Math.PI / 180;
  const lat2 = KAABA.latitude * Math.PI / 180;
  const deltaLongitude = (KAABA.longitude - longitude) * Math.PI / 180;
  const y = Math.sin(deltaLongitude) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLongitude);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function getBearingDirection(bearing) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(bearing / 45) % 8];
}

function getDistance(latitude, longitude) {
  const toRadians = (degrees) => degrees * Math.PI / 180;
  const deltaLatitude = toRadians(KAABA.latitude - latitude);
  const deltaLongitude = toRadians(KAABA.longitude - longitude);
  const a = Math.sin(deltaLatitude / 2) ** 2 + Math.cos(toRadians(latitude)) * Math.cos(toRadians(KAABA.latitude)) * Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function SectionHeading({ eyebrow, title, description, id }) {
  return <div className="section-heading" id={id}>
    <span className="eyebrow">{eyebrow}</span>
    <h2>{title}</h2>
    {description && <p>{description}</p>}
  </div>;
}

function App() {
  const initialLocation = useMemo(() => readPrayerLocation(), []);
  const savedTasbeeh = useMemo(() => readStorage('rajaazhar-tasbeeh', {
    dhikr: 'SubhanAllah', customDhikr: '', target: 33, count: 0,
  }), []);
  const [dhikr, setDhikr] = useState(savedTasbeeh.dhikr);
  const [customDhikr, setCustomDhikr] = useState(savedTasbeeh.customDhikr);
  const [target, setTarget] = useState(Number(savedTasbeeh.target) || 33);
  const [count, setCount] = useState(Number(savedTasbeeh.count) || 0);
  const [location, setLocation] = useState(initialLocation.coordinates);
  const [locationLabel, setLocationLabel] = useState(initialLocation.label);
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [prayerDate, setPrayerDate] = useState(null);
  const [loadingPrayer, setLoadingPrayer] = useState(false);
  const [prayerError, setPrayerError] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [nextPrayer, setNextPrayer] = useState(null);
  const [countdown, setCountdown] = useState('');
  const [notifications, setNotifications] = useState(() => readStorage('rajaazhar-prayer-alerts', {}).enabled || false);
  const [alertPrayers, setAlertPrayers] = useState(() => readStorage('rajaazhar-prayer-alerts', {}).prayers || ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']);
  const [bearing, setBearing] = useState(null);
  const [distance, setDistance] = useState(null);
  const [heading, setHeading] = useState(null);
  const [compassEnabled, setCompassEnabled] = useState(false);
  const [compassError, setCompassError] = useState('');
  const [reminderIndex, setReminderIndex] = useState(0);
  const [kalamIndex, setKalamIndex] = useState(0);
  const [darkMode, setDarkMode] = useState(readDarkMode);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);
  const intervalRef = useRef(null);
  const prayerRequestRef = useRef(0);
  const currentReminder = REMINDERS[reminderIndex];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('rajaazhar-dark-mode', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('rajaazhar-tasbeeh', JSON.stringify({ dhikr, customDhikr, target, count }));
  }, [dhikr, customDhikr, target, count]);

  useEffect(() => {
    localStorage.setItem('rajaazhar-prayer-alerts', JSON.stringify({ enabled: notifications, prayers: alertPrayers }));
  }, [notifications, alertPrayers]);

  useEffect(() => {
    try {
      localStorage.setItem('rajaazhar-prayer-location', JSON.stringify({
        ...location,
        label: locationLabel,
      }));
    } catch {
      setPrayerError('Your location could not be saved in this browser.');
    }
  }, [location, locationLabel]);

  const loadPrayerTimes = useCallback(async (coordinates, label) => {
    const requestId = prayerRequestRef.current + 1;
    prayerRequestRef.current = requestId;
    setLoadingPrayer(true);
    setPrayerError('');
    setLocation(coordinates);
    setLocationLabel(label);
    setBearing(getBearing(coordinates.latitude, coordinates.longitude));
    setDistance(getDistance(coordinates.latitude, coordinates.longitude));
    const date = new Date();
    const dateString = `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
    const url = `https://api.aladhan.com/v1/timings/${dateString}?latitude=${coordinates.latitude}&longitude=${coordinates.longitude}&method=3`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Prayer times are temporarily unavailable. Please try again.');
      const result = await response.json();
      if (result.code !== 200 || !result.data?.timings) throw new Error('Prayer times could not be loaded for this location.');
      if (requestId !== prayerRequestRef.current) return;
      setPrayerTimes(result.data.timings);
      setPrayerDate(result.data.date?.hijri || null);
      setNextPrayer(null);
    } catch (error) {
      if (requestId !== prayerRequestRef.current) return;
      setPrayerError(error.message || 'Could not load prayer times. Check your connection and try again.');
      setPrayerTimes(null);
    } finally {
      if (requestId === prayerRequestRef.current) setLoadingPrayer(false);
    }
  }, []);

  useEffect(() => {
    loadPrayerTimes(initialLocation.coordinates, initialLocation.label);
  }, [initialLocation, loadPrayerTimes]);

  const requestLocation = useCallback((forQibla = false) => {
    if (!navigator.geolocation) {
      const message = 'Location is not supported by this browser. Search for your city instead.';
      setPrayerError(message);
      if (forQibla) setCompassError(message);
      return;
    }
    setLocationBusy(true);
    setPrayerError('');
    if (forQibla) setCompassError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocationBusy(false);
        loadPrayerTimes({ latitude: coords.latitude, longitude: coords.longitude }, 'Your location');
      },
      (error) => {
        setLocationBusy(false);
        const message = error.code === error.PERMISSION_DENIED
          ? forQibla
            ? 'Location permission was denied. Search for a city under Prayer times to calculate Qibla.'
            : 'Location permission was denied. Search for your city to see prayer times.'
          : forQibla
            ? 'We could not determine your location. Search for a city under Prayer times to calculate Qibla.'
            : 'We could not determine your location. Search for your city to see prayer times.';
        setPrayerError(message);
        if (forQibla) setCompassError(message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  }, [loadPrayerTimes]);

  const searchCity = async (event) => {
    event.preventDefault();
    const cityName = city.trim();
    if (!cityName) {
      setPrayerError('Enter a city name to search for prayer times.');
      return;
    }
    setLoadingPrayer(true);
    setPrayerError('');
    let prayerLoadStarted = false;
    try {
      let match;
      let geocodingError = null;
      try {
        const params = new URLSearchParams({ name: cityName, count: '10', language: 'en', format: 'json' });
        const geocodingResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
        if (!geocodingResponse.ok) throw new Error('City search is temporarily unavailable.');
        const geocodingResult = await geocodingResponse.json();
        const results = geocodingResult.results || [];
        match = country.trim()
          ? results.find((result) => result.country?.toLowerCase().includes(country.trim().toLowerCase()))
          : results[0];
      } catch (error) {
        geocodingError = error;
      }
      if (!match) {
        const normalizedCity = cityName.toLowerCase();
        const normalizedCountry = country.trim().toLowerCase();
        match = CITY_FALLBACKS.find((item) => item.name.toLowerCase() === normalizedCity
          && (!normalizedCountry || item.country.toLowerCase().includes(normalizedCountry)));
      }
      if (!match && geocodingError) throw new Error('City search is temporarily unavailable. Try one of the suggested major cities.');
      if (!match) throw new Error('We could not find that city. Check the spelling or add its country.');
      prayerLoadStarted = true;
      await loadPrayerTimes(
        { latitude: Number(match.latitude), longitude: Number(match.longitude) },
        [match.name, match.country].filter(Boolean).join(', '),
      );
    } catch (error) {
      setPrayerError(error.message || 'Could not find prayer times. Check your connection and try again.');
    } finally {
      if (!prayerLoadStarted) setLoadingPrayer(false);
    }
  };

  useEffect(() => {
    if (!prayerTimes) return undefined;
    const updateCountdown = () => {
      const now = new Date();
      const upcoming = PRAYERS.filter((name) => name !== 'Sunrise').map((name) => {
        const [hour, minute] = prayerTimes[name].match(/\d{1,2}:\d{2}/)[0].split(':').map(Number);
        const time = new Date(now);
        time.setHours(hour, minute, 0, 0);
        return { name, time };
      });
      let next = upcoming.find((prayer) => prayer.time > now);
      if (!next) {
        next = upcoming[0];
        next.time.setDate(next.time.getDate() + 1);
      }
      const remaining = Math.max(0, next.time - now);
      const hours = Math.floor(remaining / 3600000);
      const minutes = Math.floor((remaining % 3600000) / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      setNextPrayer(next);
      setCountdown(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
      if (notifications && next.time - now <= 60000 && next.time - now > 59000 && alertPrayers.includes(next.name) && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(`${next.name} prayer is approaching`, { body: `${next.name} is at ${formatTime(prayerTimes[next.name])}.`, icon: '/favicon.svg' });
      }
    };
    updateCountdown();
    intervalRef.current = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalRef.current);
  }, [prayerTimes, notifications, alertPrayers]);

  const increment = useCallback(() => {
    if (target && count >= target) return;
    setCount((previous) => previous + 1);
    if ('vibrate' in navigator) navigator.vibrate(12);
  }, [count, target]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if ((event.code === 'Space' || event.code === 'Enter') && !['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(tag) && document.activeElement?.id !== 'tasbeeh-button') {
        event.preventDefault();
        increment();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [increment]);

  useEffect(() => {
    if (!location || !compassEnabled) return undefined;
    const onOrientation = (event) => {
      const compassHeading = event.webkitCompassHeading;
      const isAbsolute = event.type === 'deviceorientationabsolute' || event.absolute === true;
      const angle = typeof compassHeading === 'number'
        ? compassHeading
        : isAbsolute && typeof event.alpha === 'number'
          ? (360 - event.alpha) % 360
          : null;
      if (angle !== null && Number.isFinite(angle)) setHeading((angle + 360) % 360);
    };
    window.addEventListener('deviceorientationabsolute', onOrientation);
    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrientation);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [location, compassEnabled]);

  const enableCompass = async () => {
    setCompassError('');
    if (typeof DeviceOrientationEvent === 'undefined') {
      setCompassError('A device compass is not available here. The static Qibla direction remains accurate.');
      return;
    }
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission === 'granted') {
          setCompassEnabled(true);
          setHeading(null);
        } else {
          setCompassError('Compass permission was not granted. The static Qibla direction remains accurate.');
        }
      } catch {
        setCompassError('Could not access your device compass. The static Qibla direction remains accurate.');
      }
    } else {
      setCompassEnabled(true);
      setHeading(null);
      setCompassError('If your device has a compass, move it in a figure-eight to calibrate.');
    }
  };

  const toggleNotifications = async () => {
    if (!('Notification' in window)) {
      setPrayerError('Browser notifications are not supported on this device.');
      return;
    }
    if (!notifications) {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setPrayerError('Allow notifications in your browser settings to receive prayer reminders.');
        return;
      }
    }
    setNotifications((value) => !value);
  };

  const hijri = prayerDate
    ? `${prayerDate.day} ${prayerDate.month.en} ${prayerDate.year} AH`
    : (() => {
      const date = getHijriDate(new Date());
      return date ? `${date.day} ${date.month} ${date.year} AH` : 'Islamic calendar';
    })();

  const eventList = useMemo(() => upcomingEvents(), []);
  const qiblaRotation = bearing === null ? 0 : bearing - (heading || 0);
  const formattedDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Raja Azhar Islamic Companion home">
          <span className="brand-mark"><Moon size={21} strokeWidth={1.7} /></span>
          <span className="brand-name">raja<span>azhar</span><small>ISLAMIC COMPANION</small></span>
        </a>
        <nav className={`main-nav ${mobileMenu ? 'nav-open' : ''}`} aria-label="Main navigation">
          <a onClick={() => setMobileMenu(false)} href="#tasbeeh">Tasbeeh</a>
          <a onClick={() => setMobileMenu(false)} href="#prayer">Prayer times</a>
          <a onClick={() => setMobileMenu(false)} href="#qibla">Qibla</a>
          <a onClick={() => setMobileMenu(false)} href="#daily">Daily inspiration</a>
          <details className="nav-guides">
            <summary>Guides <ChevronDown size={13} /></summary>
            <div className="nav-guides-menu">
              <a onClick={() => setMobileMenu(false)} href="/guides/prayer-times">Prayer times guide</a>
              <a onClick={() => setMobileMenu(false)} href="/guides/qibla-direction">Qibla direction guide</a>
              <a onClick={() => setMobileMenu(false)} href="/guides/naats">Naats guide</a>
              <a onClick={() => setMobileMenu(false)} href="/guides/islamic-history">Islamic history</a>
            </div>
          </details>
        </nav>
        <div className="header-actions">
          <button className="icon-button theme-toggle" onClick={() => setDarkMode((value) => !value)} aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`}>
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <a className="button button-outline header-site" href={OFFICIAL} target="_blank" rel="noreferrer">Official site <ExternalLink size={14} /></a>
          <a className="button button-gold header-book" href={`${OFFICIAL}/contact/`} target="_blank" rel="noreferrer">Book an event <ArrowRight size={15} /></a>
          <button className="icon-button mobile-menu-button" onClick={() => setMobileMenu((value) => !value)} aria-label={mobileMenu ? 'Close menu' : 'Open menu'}>{mobileMenu ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-pattern" aria-hidden="true" />
          <div className="hero-content">
            <div className="hero-pill"><span /> A little more peace, every day</div>
            <h1>Make space for<br />what <em>matters.</em></h1>
            <p>Your everyday companion for prayer, remembrance, and the beautiful words that bring us closer.</p>
            <div className="hero-actions">
              <a className="button button-gold" href="#tasbeeh">Begin with dhikr <ArrowRight size={16} /></a>
              <a className="hero-text-link" href="#prayer">Explore your daily tools <ArrowDown size={15} /></a>
            </div>
            <div className="hero-verse">
              <span className="verse-rule" />
              <span>“Verily, in the remembrance of Allah do hearts find rest.”</span>
              <small>Qur’an 13:28</small>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-glow" />
            <div className="art-arch"><div className="arch-inner"><div className="moon-shape" /><div className="arch-star">✳</div><span className="arch-horizon" /></div></div>
            <span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✧</span><span className="art-spark spark-three">✦</span>
            <div className="art-caption"><span className="caption-line" /> A MOMENT OF STILLNESS</div>
          </div>
          <div className="hero-bottom">
            <span><span className="status-dot" /> MADE FOR YOUR EVERYDAY</span>
            <span>{formattedDate}</span>
          </div>
        </section>

        <section className="daily-strip">
          <div><span className="strip-icon"><Sun size={18} /></span><span className="strip-copy"><small>THE ISLAMIC DATE</small><strong>{hijri}</strong></span></div>
          <span className="strip-divider" />
          <div><span className="strip-icon"><MapPin size={18} /></span><span className="strip-copy"><small>YOUR LOCATION</small><strong>{locationLabel || 'Set your location below'}</strong></span></div>
          <a href="#prayer" className="strip-link">Today’s prayer times <ArrowRight size={15} /></a>
        </section>

        <div className="main-content">
          <section className="tools-section" id="tasbeeh">
            <SectionHeading eyebrow="A MOMENT OF REMEMBRANCE" title="Your daily practice." description="Small moments of dhikr, wherever your day takes you." />
            <div className="tasbeeh-card">
              <div className="tasbeeh-left">
                <div className="card-kicker"><span className="kicker-icon"><Moon size={15} /></span> DIGITAL TASBEEH</div>
                <h3>Remember, one breath at a time.</h3>
                <p>A gentle space to pause, reflect, and remember.</p>
                <label className="field-label" htmlFor="dhikr-select">CHOOSE YOUR DHIKR</label>
                <div className="select-wrap"><select id="dhikr-select" value={dhikr} onChange={(event) => setDhikr(event.target.value)}>{DHIKR.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={16} /></div>
                {dhikr === 'Custom' && <input className="text-input custom-input" value={customDhikr} onChange={(event) => setCustomDhikr(event.target.value)} placeholder="Write your own dhikr" aria-label="Custom dhikr text" />}
                <label className="field-label target-label">SET A TARGET</label>
                <div className="target-options">{TARGETS.map((value) => <button key={value} className={`target-option ${target === value ? 'target-active' : ''}`} onClick={() => { setTarget(value); setCount(0); }}>{value || '∞'}</button>)}</div>
              </div>
              <div className="tasbeeh-right">
                <div className="tasbeeh-ring" style={{ '--progress': `${target ? Math.min((count / target) * 100, 100) : 0}%` }}>
                  <div className="ring-inner"><span className="counter-number" aria-live="polite">{count}</span><span className="counter-label">OF {target || '∞'}</span><span className="ring-separator" /><span className="selected-dhikr">{dhikr === 'Custom' ? customDhikr || 'Your dhikr' : dhikr}</span></div>
                </div>
                <button className="tasbeeh-tap" id="tasbeeh-button" onClick={increment} aria-label={`Count ${dhikr}`} disabled={Boolean(target && count >= target)}><span><span>+1</span><small>TAP TO COUNT</small></span></button>
                <button className="reset-button" onClick={() => setCount(0)}><RotateCcw size={14} /> Reset counter</button>
                <span className="keyboard-hint">or press <kbd>space</kbd> anywhere</span>
              </div>
            </div>
          </section>

          <section className="tools-section" id="prayer">
            <SectionHeading eyebrow="A GENTLE REMINDER" title="Arrive at every prayer." description="Prayer times for your day, right where you are." />
            <div className="prayer-layout">
              <div className="prayer-main-card">
                <div className="prayer-topline">
                  <div><div className="card-kicker"><span className="kicker-icon"><Sun size={15} /></span> TODAY’S PRAYERS</div><h3>{locationLabel || 'Your daily prayer times'}</h3><span className="prayer-date">{formattedDate}</span></div>
                  <button className="location-button" onClick={() => requestLocation()} disabled={locationBusy}>{locationBusy ? <span className="spinner" /> : <LocateFixed size={15} />} {locationBusy ? 'Finding you…' : 'Use my location'}</button>
                </div>
                <form className="city-form" onSubmit={searchCity}>
                  <div className="search-field"><Search size={16} /><input list="major-cities" value={city} onChange={(event) => setCity(event.target.value)} placeholder="Search any city" aria-label="Search city" /><datalist id="major-cities">{CITY_FALLBACKS.map((item) => <option key={item.name} value={item.name}>{item.country}</option>)}</datalist></div>
                  <input className="country-input" value={country} onChange={(event) => setCountry(event.target.value)} placeholder="Country (optional)" aria-label="Country" />
                  <button className="search-button" type="submit" disabled={loadingPrayer}>{loadingPrayer ? 'Loading…' : 'Find times'} <ArrowRight size={15} /></button>
                </form>
                {prayerError && <p className="inline-error" role="alert">{prayerError}</p>}
                {prayerTimes ? <div className="prayer-times">
                  {PRAYERS.map((name, index) => <div key={name} className={`prayer-time ${nextPrayer?.name === name ? 'prayer-next' : ''}`}>
                    <span className="prayer-time-icon">{index === 0 ? <Moon size={17} /> : index === 1 ? <Sun size={17} /> : index === 4 ? <Sun size={17} /> : <span className="prayer-dot" />}</span>
                    <span className="prayer-name">{name}{nextPrayer?.name === name && <small>NEXT</small>}</span>
                    <span className="prayer-hour">{formatTime(prayerTimes[name])}</span>
                  </div>)}
                </div> : <div className="prayer-empty">{loadingPrayer ? <><span className="spinner" /> Loading prayer times…</> : <><Globe2 size={21} /><span>Choose your location or search a city<br /><small>Prayer times are calculated for your local area.</small></span></>}</div>}
                <div className="prayer-footnote"><span><span className="green-dot" /> CALCULATION: MUSLIM WORLD LEAGUE</span><button onClick={toggleNotifications}><Bell size={14} /> {notifications ? 'Reminders on' : 'Turn on reminders'}</button></div>
                {notifications && <div className="alert-choices" aria-label="Select prayer reminders">{PRAYERS.filter((name) => name !== 'Sunrise').map((name) => <label key={name}><input type="checkbox" checked={alertPrayers.includes(name)} onChange={(event) => setAlertPrayers((current) => event.target.checked ? [...current, name] : current.filter((item) => item !== name))} /> {name}</label>)}</div>}
              </div>
              <aside className="countdown-card">
                <div className="countdown-decoration"><Moon size={22} /></div>
                <span className="countdown-kicker">UNTIL THE NEXT PRAYER</span>
                <h3>{nextPrayer?.name || 'A moment for you'}</h3>
                <div className="countdown-time">{countdown || '--:--:--'}</div>
                <div className="countdown-line"><span /></div>
                <p>{nextPrayer ? `A little while until ${nextPrayer.name}.` : 'Set your location to see the next prayer.'}</p>
                <span className="countdown-ayah">Take a breath. Be here.</span>
              </aside>
            </div>
          </section>

          <section className="tools-section" id="qibla">
            <SectionHeading eyebrow="FIND YOUR DIRECTION" title="A compass for the heart." description="Find the direction of the Kaaba, wherever you may be." />
            <div className="qibla-card">
              <div className="qibla-info">
                <div className="card-kicker"><span className="kicker-icon"><Compass size={15} /></span> YOUR QIBLA DIRECTION</div>
                <h3>Wherever you are,<br /><em>face the same way.</em></h3>
                <p>The direction is calculated from your selected location. Enable your device compass for live alignment.</p>
                <div className="qibla-stats">
                  <div><span>BEARING</span><strong>{bearing !== null ? `${Math.round(bearing)}° ${getBearingDirection(bearing)}` : '—°'}</strong><small>from true north</small></div>
                  <span className="stats-divider" />
                  <div><span>DISTANCE TO MAKKAH</span><strong>{distance !== null ? Math.round(distance).toLocaleString() : '—'} <small>km</small></strong><small>great-circle distance</small></div>
                </div>
                <button className="button button-green compass-button" onClick={enableCompass}><Compass size={16} /> Enable Compass / Calibrate <ArrowRight size={15} /></button>
                {compassError && <p className="compass-message" role="status">{compassError}</p>}
                {locationLabel && <span className="qibla-location"><MapPin size={13} /> {locationLabel}</span>}
              </div>
              <div className="compass-stage">
                <div className="compass-glow" />
                <div className="compass" aria-label={bearing !== null ? `Qibla bearing ${Math.round(bearing)} degrees` : 'Qibla compass'}>
                  <div className="compass-label north">N</div><div className="compass-label east">E</div><div className="compass-label south">S</div><div className="compass-label west">W</div>
                  <div className="compass-ticks" />
                  <div className="compass-needle" style={{ transform: `translate(-50%, -50%) rotate(${qiblaRotation}deg)` }}><span className="needle-top"><Crosshair size={25} /></span><span className="needle-bottom" /></div>
                  <div className="compass-center"><span>✦</span></div>
                </div>
                <div className="compass-caption"><span className="compass-caption-dot" /> {heading !== null ? 'LIVE DEVICE COMPASS' : bearing !== null ? `QIBLA ${Math.round(bearing)}° ${getBearingDirection(bearing)} FROM NORTH` : 'DIRECTION TO MAKKAH'}</div>
              </div>
            </div>
          </section>

          <section className="tools-section" id="daily">
            <SectionHeading eyebrow="CARRY A LITTLE LIGHT" title="Let the day inspire you." description="Words to listen to, remember, and carry into your day." />
            <div className="daily-grid">
              <article className="daily-card kalam-card">
                <div className="daily-card-top"><span className="card-kicker"><span className="kicker-icon"><Headphones size={15} /></span> SELECTED KALAM</span><span className="kalam-count">0{kalamIndex + 1} <span>/ 04</span></span></div>
                <div className="kalam-art"><span className="kalam-art-orbit orbit-one" /><span className="kalam-art-orbit orbit-two" /><span className="kalam-art-moon">☾</span><span className="kalam-art-star">✳</span><span className="kalam-art-label">A VOICE OF DEVOTION</span></div>
                <div className="kalam-content"><span className="kalam-category">NAAT BY AZHAR RAJA</span><h3>{KALAMS[kalamIndex].title}</h3><p>{KALAMS[kalamIndex].reflection}</p>
                  <div className="kalam-actions"><a className="button button-green" href={`${OFFICIAL}/`} target="_blank" rel="noreferrer"><Volume2 size={15} /> Listen on RajaAzhar.com <ExternalLink size={13} /></a><div className="carousel-actions"><button onClick={() => setKalamIndex((index) => (index + KALAMS.length - 1) % KALAMS.length)} aria-label="Previous kalam"><ArrowLeft size={17} /></button><button onClick={() => setKalamIndex((index) => (index + 1) % KALAMS.length)} aria-label="Next kalam"><ArrowRight size={17} /></button></div></div>
                </div>
              </article>
              <article className="daily-card hijri-card">
                <div className="card-kicker"><span className="kicker-icon"><Globe2 size={15} /></span> THE ISLAMIC CALENDAR</div>
                <div className="hijri-date-block"><span className="hijri-date-label">TODAY, IN THE HIJRI CALENDAR</span><strong>{prayerDate ? `${prayerDate.day}` : getHijriDate(new Date())?.day || '—'}</strong><span className="hijri-month">{prayerDate ? `${prayerDate.month.en} ${prayerDate.year} AH` : hijri}</span><span className="hijri-gregorian">{formattedDate}</span></div>
                <div className="upcoming-events"><span className="events-label">LOOKING AHEAD</span>{eventList.slice(0, 3).map((event) => <div className="event-row" key={event.name}><span className="event-icon"><Moon size={13} /></span><span>{event.name}</span><strong>{event.date ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(event.date) : `${event.day} / ${event.month}`}</strong></div>)}</div>
              </article>
              <article className="daily-card reminder-card">
                <div className="reminder-top"><span className="card-kicker"><span className="kicker-icon"><BookOpen size={15} /></span> A DAILY REMINDER</span><span className="reminder-index">0{reminderIndex + 1} / 04</span></div>
                <div className="reminder-mark">“</div><h3>{currentReminder.title}</h3><blockquote>{currentReminder.text}</blockquote><span className="hadith-source">{currentReminder.source}</span>
                <div className="sunnah-note"><span className="sunnah-leaf"><Heart size={15} /></span><span><strong>A sunnah to carry with you</strong><small>{currentReminder.tip}</small></span></div>
                <div className="reminder-controls"><div className="reminder-dots">{REMINDERS.map((item, index) => <button key={item.title} className={index === reminderIndex ? 'dot-active' : ''} aria-label={`Show reminder ${index + 1}`} onClick={() => setReminderIndex(index)} />)}</div><button className="next-reminder" onClick={() => setReminderIndex((index) => (index + 1) % REMINDERS.length)}>Another reminder <ArrowRight size={14} /></button></div>
              </article>
            </div>
            <p className="hadith-disclaimer">Hadith references are provided for convenience. Please consult trusted scholars and source collections for context and grading.</p>
          </section>

          <section className="closing-banner">
            <div className="closing-orb" aria-hidden="true">✦</div>
            <div><span className="eyebrow">KEEP THE BEAUTIFUL MOMENTS GOING</span><h2>Let the heart remember.</h2><p>Discover more naat, poetry, and moments of devotion with Azhar Raja.</p></div>
            <a className="button button-gold" href={OFFICIAL} target="_blank" rel="noreferrer">Visit RajaAzhar.com <ExternalLink size={15} /></a>
          </section>
        </div>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-about"><a className="brand footer-brand" href="#home"><span className="brand-mark"><Moon size={20} /></span><span className="brand-name">raja<span>azhar</span><small>ISLAMIC COMPANION</small></span></a><p>A little space for prayer, remembrance, and the things that bring us closer.</p><span className="official-note"><Check size={14} /> Official companion to RajaAzhar.com</span></div>
          <div className="footer-links"><h4>EXPLORE</h4><a href="/guides/prayer-times">Prayer times guide</a><a href="/guides/qibla-direction">Qibla direction guide</a><a href="/guides/naats">About naats</a><a href="/guides/islamic-history">Islamic history</a><a href={`${OFFICIAL}/audio-naats/`} target="_blank" rel="noreferrer">Audio Naats <ExternalLink size={12} /></a><a href={`${OFFICIAL}/video-naats/`} target="_blank" rel="noreferrer">Video Naats <ExternalLink size={12} /></a><a href={`${OFFICIAL}/naat-lyrics/`} target="_blank" rel="noreferrer">Naat Lyrics <ExternalLink size={12} /></a></div>
          <div className="footer-links"><h4>MORE FROM RAJA AZHAR</h4><a href={`${OFFICIAL}/`} target="_blank" rel="noreferrer">Islamic Calendar <ExternalLink size={12} /></a><a href={`${OFFICIAL}/contact/`} target="_blank" rel="noreferrer">Book an Event <ExternalLink size={12} /></a><a href="mailto:support@rajaazhar.com">Get in touch <ArrowRight size={13} /></a></div>
          <div className="footer-contact"><span className="contact-icon"><Heart size={17} /></span><span><small>HERE TO HELP</small><a href="mailto:support@rajaazhar.com">support@rajaazhar.com</a></span></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} RajaAzhar.com · An official companion &amp; Islamic utility hub.</span><a href={OFFICIAL} target="_blank" rel="noreferrer">Visit the official site <ArrowRight size={13} /></a></div>
      </footer>
    </div>
  );
}

export default App;
