// عناصر صفحه که در کد با آن‌ها کار داریم
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const message = document.getElementById("message");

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

  showMessage("در حال جستجوی شهر ...", "info");

  try {
    const data = await getJson(url);

    // وقتی شهری پیدا نشود پاسخ 200 است ولی فیلد results ندارد
    if (!data.results) {
      showMessage("شهری با این نام پیدا نشد", "error");
      return;
    }

    showMessage(data.results.length + " شهر پیدا شد.", "info");
  } catch (error) {
    showMessage("در دریافت اطلاعات مشکلی پیش آمد.", "error");
  }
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
