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

// ارسال فرم با دکمه یا Enter؛ جلوی بارگذاری دوباره‌ی صفحه را می‌گیریم
searchForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const cityName = cityInput.value.trim();

  // اگر کادر خالی باشد هیچ درخواستی فرستاده نمی‌شود
  if (cityName === "") {
    showMessage("لطفاً نام یک شهر را وارد کنید.", "error");
    return;
  }

  showMessage("جستجو برای «" + cityName + "» ...", "info");
});
