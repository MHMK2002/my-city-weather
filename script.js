// مدت اعتبار داده‌ی ذخیره شده: ۳۰ دقیقه (به میلی‌ثانیه)
const CACHE_LIFETIME = 30 * 60 * 1000;

// عناصر صفحه که در کد با آن‌ها کار داریم
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchButton = document.getElementById("search-button");
const message = document.getElementById("message");
const citySection = document.getElementById("city-section");
const cityList = document.getElementById("city-list");
const currentCard = document.getElementById("current-card");
const forecastSection = document.getElementById("forecast-section");
const forecastList = document.getElementById("forecast-list");

// جدول کدهای وضعیت هوا (WMO)؛ فقط همین یک جا نوشته شده و همه‌جا از آن استفاده می‌شود
const weatherCodes = [
  { codes: [0], text: "صاف", icon: "☀️" },
  { codes: [1, 2], text: "کمی ابری", icon: "🌤️" },
  { codes: [3], text: "ابری", icon: "☁️" },
  { codes: [45, 48], text: "مه", icon: "🌫️" },
  { codes: [51, 53, 55, 56, 57], text: "نم‌نم باران", icon: "🌦️" },
  { codes: [61, 63, 65, 66, 67], text: "باران", icon: "🌧️" },
  { codes: [71, 73, 75, 77], text: "برف", icon: "❄️" },
  { codes: [80, 81, 82], text: "رگبار باران", icon: "☔" },
  { codes: [85, 86], text: "رگبار برف", icon: "🌨️" },
  { codes: [95, 96, 99], text: "رعد و برق", icon: "⛈️" },
];

// پیدا کردن توضیح فارسی و نماد یک کد وضعیت هوا
function getWeatherInfo(code) {
  for (const item of weatherCodes) {
    if (item.codes.includes(code)) {
      return item;
    }
  }
  // کدی که در جدول نیست
  return { text: "نامشخص", icon: "❔" };
}

// گرد کردن عدد و نوشتن آن با رقم‌های فارسی
function toPersianNumber(value) {
  const rounded = Math.round(value);
  // برای اینکه «-۰» نمایش داده نشود
  return (rounded === 0 ? 0 : rounded).toLocaleString("fa-IR");
}

// نوشتن دما با یکای درجه‌ی سلسیوس؛ اگر مقدار نبود خط تیره می‌گذارد
function formatTemperature(value) {
  if (value === null || value === undefined) {
    return "-";
  }
  return toPersianNumber(value) + "°C";
}

// نمایش یک پیام در بخش پیام‌ها؛ type یکی از "info" یا "error" است
function showMessage(text, type) {
  message.textContent = text;
  message.className = "message " + type;
}

// پنهان کردن بخش پیام‌ها
function hideMessage() {
  message.textContent = "";
  message.className = "message hidden";
}

// پنهان کردن نتیجه‌های قبلی پیش از یک جستجوی تازه
function hideResults() {
  citySection.classList.add("hidden");
  currentCard.classList.add("hidden");
  forecastSection.classList.add("hidden");
}

// غیرفعال کردن دکمه‌ی جستجو در زمان انتظار تا کاربر دو بار درخواست نفرستد
function setLoading(isLoading) {
  searchButton.disabled = isLoading;
}

// گرفتن یک آدرس با fetch و برگرداندن پاسخ JSON آن؛ برای هر مشکل یک پیام فارسی می‌سازد
async function getJson(url) {
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    // fetch وقتی خطا می‌دهد که پاسخی از سرور نرسد (مثلاً اینترنت قطع است)
    throw new Error("ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.");
  }

  // سرور جواب داده ولی با کد خطا (مثلاً ۴۰۰ یا ۵۰۰)
  if (!response.ok) {
    throw new Error("سرور پاسخ درستی نداد (کد " + toPersianNumber(response.status) + "). لطفاً کمی بعد دوباره تلاش کنید.");
  }

  // اگر پاسخ JSON درستی نبود، پیام انگلیسی مرورگر را به کاربر نشان نمی‌دهیم
  try {
    return await response.json();
  } catch (error) {
    throw new Error("پاسخ سرور قابل خواندن نبود. لطفاً کمی بعد دوباره تلاش کنید.");
  }
}

// جستجوی نام شهر با رابط اول (پیدا کردن شهر)
async function searchCity(cityName) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=5&language=fa`;

  hideResults();
  showMessage("در حال جستجوی شهر ...", "info");
  setLoading(true);

  try {
    const data = await getJson(url);

    // وقتی شهری پیدا نشود پاسخ 200 است ولی فیلد results ندارد (یا خالی است)
    if (!data.results || data.results.length === 0) {
      showMessage("شهری با این نام پیدا نشد", "error");
      return;
    }

    if (data.results.length === 1) {
      // فقط یک شهر پیدا شد؛ مستقیم سراغ هوای آن می‌رویم
      await showWeather(data.results[0]);
    } else {
      hideMessage();
      showCityList(data.results);
    }
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    setLoading(false);
  }
}

// ساختن فهرست شهرها تا کاربر یکی را انتخاب کند
function showCityList(cities) {
  cityList.innerHTML = "";

  for (const city of cities) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "city-option";

    const name = document.createElement("strong");
    name.textContent = city.name;

    // استان و کشور؛ اگر یکی از آن‌ها نبود حذف می‌شود
    const place = document.createElement("span");
    place.textContent = [city.admin1, city.country].filter(Boolean).join("، ");

    button.append(name, place);

    // با کلیک روی هر گزینه هوای همان شهر نشان داده می‌شود
    button.addEventListener("click", async function () {
      try {
        await showWeather(city);
      } catch (error) {
        showMessage("نمایش هوای این شهر ممکن نشد. لطفاً دوباره تلاش کنید.", "error");
      }
    });

    const item = document.createElement("li");
    item.appendChild(button);
    cityList.appendChild(item);
  }

  citySection.classList.remove("hidden");
}

// کلید ذخیره در localStorage از مختصات شهر ساخته می‌شود، نه از متنی که کاربر تایپ کرده
function getCacheKey(city) {
  return "weather_" + city.latitude + "_" + city.longitude;
}

// خواندن داده‌ی ذخیره شده؛ اگر نبود یا خراب بود null برمی‌گرداند
function readCache(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    // داده‌ای که شکل درستی ندارد را نادیده می‌گیریم
    if (saved && saved.time && saved.data && saved.data.current && saved.data.daily) {
      return saved;
    }
  } catch (error) {
    // اگر localStorage در دسترس نبود یا داده خراب بود، مثل نبودن داده رفتار می‌کنیم
  }
  return null;
}

// ذخیره‌ی پاسخ رابط دوم همراه با زمان دریافت آن
function saveCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ time: Date.now(), data: data }));
  } catch (error) {
    // اگر حافظه پر یا بسته بود فقط ذخیره نمی‌شود و هوا باز هم نشان داده می‌شود
  }
}

// گرفتن هوای شهر انتخاب شده (از حافظه‌ی موقت یا رابط دوم) و نمایش آن
async function showWeather(city) {
  const key = getCacheKey(city);
  const saved = readCache(key);

  hideResults();

  // اگر داده‌ی این شهر کمتر از ۳۰ دقیقه پیش گرفته شده، درخواست تازه نمی‌فرستیم
  if (saved && Date.now() - saved.time < CACHE_LIFETIME) {
    const minutes = Math.floor((Date.now() - saved.time) / 60000);
    const ago = minutes === 0 ? "کمتر از یک دقیقه" : toPersianNumber(minutes) + " دقیقه";

    showCurrent(city, saved.data.current);
    showForecast(saved.data.daily);
    showMessage("این اطلاعات از حافظه‌ی موقت خوانده شد و " + ago + " پیش گرفته شده است.", "info");
    return;
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`;

  showMessage("در حال دریافت وضعیت هوا ...", "info");
  setLoading(true);

  try {
    const data = await getJson(url);
    hideMessage();
    showCurrent(city, data.current);
    showForecast(data.daily);
    // داده‌ی قبلی این شهر (اگر بود) با داده‌ی تازه جایگزین می‌شود
    saveCache(key, data);
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    setLoading(false);
  }
}

// پر کردن کارت بزرگ هوای فعلی
function showCurrent(city, current) {
  const info = getWeatherInfo(current.weather_code);

  document.getElementById("current-city").textContent = [city.name, city.country].filter(Boolean).join("، ");
  document.getElementById("current-text").textContent = info.text;
  document.getElementById("current-icon").textContent = info.icon;
  document.getElementById("current-temp").textContent = formatTemperature(current.temperature_2m);
  document.getElementById("current-feels").textContent = formatTemperature(current.apparent_temperature);
  document.getElementById("current-humidity").textContent = toPersianNumber(current.relative_humidity_2m) + "٪";
  document.getElementById("current-wind").textContent = toPersianNumber(current.wind_speed_10m) + " کیلومتر بر ساعت";

  // روز یا شب: فقط کلاس night اضافه یا حذف می‌شود و رنگ‌ها در CSS هستند
  if (current.is_day === 1) {
    currentCard.classList.remove("night");
  } else {
    currentCard.classList.add("night");
  }

  currentCard.classList.remove("hidden");
}

// نام روز هفته را به فارسی برمی‌گرداند (مثلاً «پنجشنبه»)
function getDayName(dateText) {
  // با اضافه کردن T00:00 تاریخ به وقت محلی خوانده می‌شود و روز جابه‌جا نمی‌شود
  return new Date(dateText + "T00:00").toLocaleDateString("fa-IR", { weekday: "long" });
}

// ساختن هفت کارت کوچک پیش‌بینی؛ daily یک شیء از آرایه‌هاست و روز i در خانه‌ی i هر آرایه است
function showForecast(daily) {
  forecastList.innerHTML = "";

  for (let i = 0; i < daily.time.length; i++) {
    const info = getWeatherInfo(daily.weather_code[i]);
    const rain = daily.precipitation_probability_max[i];

    // برای کارت اول به جای نام روز «امروز» می‌نویسیم
    const dayName = i === 0 ? "امروز" : getDayName(daily.time[i]);

    const card = document.createElement("div");
    card.className = i === 0 ? "day-card today" : "day-card";
    card.innerHTML = `
      <span class="day-name">${dayName}</span>
      <span class="day-icon" title="${info.text}">${info.icon}</span>
      <span class="day-text">${info.text}</span>
      <span class="day-temps">
        <span class="day-max" title="بیشترین دما">${formatTemperature(daily.temperature_2m_max[i])}</span>
        <span class="day-min" title="کمترین دما">${formatTemperature(daily.temperature_2m_min[i])}</span>
      </span>
      <span class="day-rain" title="احتمال بارش">💧 ${rain === null ? "-" : toPersianNumber(rain) + "٪"}</span>
    `;
    forecastList.appendChild(card);
  }

  forecastSection.classList.remove("hidden");
}

// ارسال فرم با دکمه یا Enter؛ جلوی بارگذاری دوباره‌ی صفحه را می‌گیریم
searchForm.addEventListener("submit", function (event) {
  event.preventDefault();

  // اگر هنوز منتظر جواب درخواست قبلی هستیم، کاری نمی‌کنیم
  if (searchButton.disabled) {
    return;
  }

  const cityName = cityInput.value.trim();

  // اگر کادر خالی باشد هیچ درخواستی فرستاده نمی‌شود
  if (cityName === "") {
    hideResults();
    showMessage("لطفاً نام یک شهر را وارد کنید.", "error");
    return;
  }

  searchCity(cityName);
});
