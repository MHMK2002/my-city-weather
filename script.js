// عناصر صفحه که در کد با آن‌ها کار داریم
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const message = document.getElementById("message");
const citySection = document.getElementById("city-section");
const cityList = document.getElementById("city-list");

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
}

// گرفتن یک آدرس با fetch و برگرداندن پاسخ JSON آن
async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("پاسخ سرور درست نبود");
  }
  return await response.json();
}

// جستجوی نام شهر با رابط اول (پیدا کردن شهر)
async function searchCity(cityName) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=5&language=fa`;

  hideResults();
  showMessage("در حال جستجوی شهر ...", "info");

  try {
    const data = await getJson(url);

    // وقتی شهری پیدا نشود پاسخ 200 است ولی فیلد results ندارد
    if (!data.results) {
      showMessage("شهری با این نام پیدا نشد", "error");
      return;
    }

    if (data.results.length === 1) {
      // فقط یک شهر پیدا شد؛ مستقیم سراغ هوای آن می‌رویم
      showWeather(data.results[0]);
    } else {
      hideMessage();
      showCityList(data.results);
    }
  } catch (error) {
    showMessage("در دریافت اطلاعات مشکلی پیش آمد.", "error");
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
    button.addEventListener("click", function () {
      showWeather(city);
    });

    const item = document.createElement("li");
    item.appendChild(button);
    cityList.appendChild(item);
  }

  citySection.classList.remove("hidden");
}

// نمایش هوای شهر انتخاب شده (فعلاً فقط نام شهر)
function showWeather(city) {
  hideResults();
  showMessage("شهر انتخاب شده: " + city.name + "، " + city.country, "info");
}

// ارسال فرم با دکمه یا Enter؛ جلوی بارگذاری دوباره‌ی صفحه را می‌گیریم
searchForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const cityName = cityInput.value.trim();

  // اگر کادر خالی باشد هیچ درخواستی فرستاده نمی‌شود
  if (cityName === "") {
    showMessage("لطفاً نام یک شهر را وارد کنید.", "error");
    return;
  }

  searchCity(cityName);
});
