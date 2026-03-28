// الرابط الأساسي لقاعدة بياناتك
const BASE_URL = "https://slaa-343dc-default-rtdb.firebaseio.com/users";

const prayersList = [
    { id: 'fajr', name: 'الفجر' },
    { id: 'dhuhr', name: 'الظهر' },
    { id: 'asr', name: 'العصر' },
    { id: 'maghrib', name: 'المغرب' },
    { id: 'isha', name: 'العشاء' }
];

let currentUser = null;
let isLoginMode = true;
let appData = null;

// دالة التشغيل عند فتح الصفحة
window.onload = () => {
    const savedUser = localStorage.getItem('loggedInUser');
    if (savedUser) {
        currentUser = savedUser;
        loadUserData();
    }
};

// --- نظام تسجيل الدخول وإنشاء الحساب ---
window.toggleAuthMode = function() {
    isLoginMode = !isLoginMode;
    document.getElementById('auth-title').innerText = isLoginMode ? 'تسجيل الدخول' : 'إنشاء حساب جديد';
    document.getElementById('auth-btn').innerText = isLoginMode ? 'دخول' : 'إنشاء الحساب';
    document.getElementById('auth-switch').innerText = isLoginMode ? 'ليس لديك حساب؟ اضغط هنا لإنشاء حساب جديد' : 'لديك حساب بالفعل؟ تسجيل الدخول';
    document.getElementById('auth-msg').innerText = '';
};

window.handleAuth = async function() {
    const user = document.getElementById('username').value.trim().toLowerCase();
    const pass = document.getElementById('password').value.trim();
    const msgBox = document.getElementById('auth-msg');

    if (!user || !pass) return msgBox.innerText = 'الرجاء إدخال اسم المستخدم وكلمة المرور.';
    if (user.includes(' ') || user.includes('/') || user.includes('.')) return msgBox.innerText = 'اسم المستخدم يجب ألا يحتوي على مسافات أو رموز.';

    msgBox.innerText = 'جاري الاتصال... ⏳';
    msgBox.style.color = '#2980b9';

    try {
        const res = await fetch(`${BASE_URL}/${user}.json`);
        const userData = await res.json();

        if (isLoginMode) {
            // تسجيل الدخول
            if (!userData) {
                msgBox.style.color = '#c62828';
                msgBox.innerText = 'الحساب غير موجود. تأكد من الاسم أو قم بإنشاء حساب جديد.';
            } else if (userData.password !== pass) {
                msgBox.style.color = '#c62828';
                msgBox.innerText = 'كلمة المرور غير صحيحة.';
            } else {
                // نجاح الدخول
                loginSuccess(user, userData.appData);
            }
        } else {
            // إنشاء حساب
            if (userData) {
                msgBox.style.color = '#c62828';
                msgBox.innerText = 'اسم المستخدم محجوز مسبقاً، اختر اسماً آخر.';
            } else {
                // إنشاء البيانات الأساسية للحساب الجديد
                const newUser = {
                    password: pass,
                    appData: {
                        targetDays: 0,
                        prayers: { fajr: {completed: 0}, dhuhr: {completed: 0}, asr: {completed: 0}, maghrib: {completed: 0}, isha: {completed: 0} }
                    }
                };
                await fetch(`${BASE_URL}/${user}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newUser)
                });
                loginSuccess(user, newUser.appData);
            }
        }
    } catch (error) {
        msgBox.style.color = '#c62828';
        msgBox.innerText = 'حدث خطأ في الاتصال بالسيرفر.';
    }
};

function loginSuccess(user, data) {
    currentUser = user;
    appData = data;
    localStorage.setItem('loggedInUser', user);
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('main-app').classList.remove('hidden');
    document.getElementById('welcome-msg').innerText = `أهلاً بك يا ${user} 👋`;

    // إذا كان الرصيد صفر (حساب جديد)، أظهر شاشة الإعداد فقط
    if (!appData || appData.targetDays === 0) {
        document.getElementById('setup-section').classList.remove('hidden');
        document.getElementById('dashboard-sections').classList.add('hidden');
    } else {
        // إذا كان هناك رصيد مسبق، أظهر لوحة التحكم مباشرة
        document.getElementById('setup-section').classList.add('hidden');
        document.getElementById('dashboard-sections').classList.remove('hidden');
        showTables();
    }
}

async function loadUserData() {
    try {
        const res = await fetch(`${BASE_URL}/${currentUser}.json`);
        const userData = await res.json();
        if (userData) {
            loginSuccess(currentUser, userData.appData);
        } else {
            logout();
        }
    } catch (e) {
        alert('حدث خطأ في جلب بياناتك السحابية.');
    }
}

// ---- التعديل الخاص بزر الخروج لموقع CodePen ----
window.logout = function() {
    // 1. مسح بيانات تسجيل الدخول من المتصفح
    localStorage.removeItem('loggedInUser');
    
    // 2. تصفير بيانات المستخدم الحالي
    currentUser = null;
    appData = null;
    
    // 3. إخفاء واجهة التطبيق وإظهار شاشة الدخول
    document.getElementById('main-app').classList.add('hidden');
    document.getElementById('setup-section').classList.add('hidden');
    document.getElementById('dashboard-sections').classList.add('hidden');
    document.getElementById('auth-section').classList.remove('hidden');
    
    // 4. تفريغ خانات اسم المستخدم وكلمة المرور ورسائل الخطأ
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('auth-msg').innerText = '';
    
    // 5. إعادة الشاشة لوضع "تسجيل الدخول" الافتراضي
    isLoginMode = true;
    document.getElementById('auth-title').innerText = 'تسجيل الدخول';
    document.getElementById('auth-btn').innerText = 'دخول';
    document.getElementById('auth-switch').innerText = 'ليس لديك حساب؟ اضغط هنا لإنشاء حساب جديد';
};

// --- نظام التطبيق الأساسي ---

window.startTracking = function() {
    const yearsInput = document.getElementById('missed-years').value;
    const years = parseFloat(yearsInput);
    if (isNaN(years) || years <= 0) return alert('الرجاء إدخال عدد سنوات صحيح.');

    appData.targetDays = Math.round(years * 365);
    
    saveDataToServer(); 
    document.getElementById('setup-section').classList.add('hidden');
    document.getElementById('dashboard-sections').classList.remove('hidden');
    showTables();
};

// الدالة الجديدة: تعديل الرصيد
window.editBalance = function() {
    const newYearsInput = prompt("أدخل عدد السنوات الكلي الجديد:\n(ملاحظة: سيتم تحديث رصيدك المطلوب، ولن تفقد أي صلوات قمت بإنجازها مسبقاً)");
    
    if (newYearsInput === null || newYearsInput.trim() === "") return; // إذا ضغط إلغاء
    
    const newYears = parseFloat(newYearsInput);
    if (isNaN(newYears) || newYears <= 0) {
        alert('الرجاء إدخال عدد سنوات صحيح.');
        return;
    }

    // تحديث الأيام المستهدفة فقط
    appData.targetDays = Math.round(newYears * 365);
    
    saveDataToServer();
    showTables();
    alert("تم تحديث رصيدك الكلي بنجاح!");
};

const formatNum = (num) => parseFloat(num.toFixed(1));

window.showTables = function() {
    document.getElementById('achievements-tbody').innerHTML = '';
    document.getElementById('weekly-tbody').innerHTML = '';
    document.getElementById('monthly-tbody').innerHTML = '';
    document.getElementById('yearly-tbody').innerHTML = '';

    const targetDays = appData.targetDays;

    prayersList.forEach(p => {
        const completed = appData.prayers[p.id].completed;
        let remainingDays = targetDays - completed;
        if (remainingDays < 0) remainingDays = 0; // حماية من الأرقام السالبة إذا عدل الرصيد لرقم أقل مما أنجزه
        const isOverallDone = remainingDays <= 0;

        const remWeeks = formatNum(remainingDays / 7);
        const remMonths = formatNum(remainingDays / 30);
        const remYears = formatNum(remainingDays / 365);

        let achTr = document.createElement('tr');
        achTr.innerHTML = `
            <td><strong>${p.name}</strong></td>
            <td class="action-cell">
                <input type="number" id="input-${p.id}" class="action-input" min="1" placeholder="العدد" ${isOverallDone ? 'disabled' : ''}>
                <button class="btn-add" onclick="addProgress('${p.id}')" ${isOverallDone ? 'disabled' : ''}>إضافة +</button>
                <button class="btn-sub" onclick="subtractProgress('${p.id}')" ${completed === 0 ? 'disabled' : ''}>نقص -</button>
            </td>
            <td style="font-weight: bold; color: ${isOverallDone ? 'green' : 'black'}">${isOverallDone ? 'اكتملت ✅' : remainingDays}</td>
            <td>${isOverallDone ? '-' : remWeeks}</td>
            <td>${isOverallDone ? '-' : remMonths}</td>
            <td>${isOverallDone ? '-' : remYears}</td>
        `;
        document.getElementById('achievements-tbody').appendChild(achTr);

        // حسابات الأسبوع
        let weekNo = Math.floor(completed / 7) + 1;
        let weekTarget = Math.min(7, targetDays - (weekNo - 1) * 7);
        let weekProg = completed % 7;
        if(isOverallDone) { weekNo = Math.ceil(targetDays/7); weekProg = weekTarget; }
        let isWeekDone = weekProg >= weekTarget;

        let weekTr = document.createElement('tr');
        weekTr.innerHTML = `
            <td><strong>${p.name}</strong></td>
            <td>الأسبوع ${weekNo}</td>
            <td style="font-weight: bold;">${weekProg} / ${weekTarget}</td>
            <td class="${isWeekDone && !isOverallDone ? 'status-done' : (isOverallDone ? 'status-done' : 'status-progress')}">
                ${isOverallDone ? 'مكتمل نهائياً ✅' : (isWeekDone ? 'انتهى أسبوعك ✅' : 'قيد الإنجاز ⏳')}
            </td>
        `;
        document.getElementById('weekly-tbody').appendChild(weekTr);

        // حسابات الشهر
        let monthNo = Math.floor(completed / 30) + 1;
        let monthTarget = Math.min(30, targetDays - (monthNo - 1) * 30);
        let monthProg = completed % 30;
        if(isOverallDone) { monthNo = Math.ceil(targetDays/30); monthProg = monthTarget; }
        let isMonthDone = monthProg >= monthTarget;

        let monthTr = document.createElement('tr');
        monthTr.innerHTML = `
            <td><strong>${p.name}</strong></td>
            <td>الشهر ${monthNo}</td>
            <td style="font-weight: bold;">${monthProg} / ${monthTarget}</td>
            <td class="${isMonthDone && !isOverallDone ? 'status-done' : (isOverallDone ? 'status-done' : 'status-progress')}">
                ${isOverallDone ? 'مكتمل نهائياً ✅' : (isMonthDone ? 'انتهى شهرك ✅' : 'قيد الإنجاز ⏳')}
            </td>
        `;
        document.getElementById('monthly-tbody').appendChild(monthTr);

        // حسابات السنة
        let yearNo = Math.floor(completed / 365) + 1;
        let yearTarget = Math.min(365, targetDays - (yearNo - 1) * 365);
        let yearProg = completed % 365;
        if(isOverallDone) { yearNo = Math.ceil(targetDays/365); yearProg = yearTarget; }
        let isYearDone = yearProg >= yearTarget;

        let yearTr = document.createElement('tr');
        yearTr.innerHTML = `
            <td><strong>${p.name}</strong></td>
            <td>السنة ${yearNo}</td>
            <td style="font-weight: bold;">${yearProg} / ${yearTarget}</td>
            <td class="${isYearDone && !isOverallDone ? 'status-done' : (isOverallDone ? 'status-done' : 'status-progress')}">
                ${isOverallDone ? 'مكتمل نهائياً ✅' : (isYearDone ? 'انتهت سنتك ✅' : 'قيد الإنجاز ⏳')}
            </td>
        `;
        document.getElementById('yearly-tbody').appendChild(yearTr);
    });
};

window.addProgress = function(prayerId) {
    const inputField = document.getElementById(`input-${prayerId}`);
    const amount = parseInt(inputField.value);
    if (isNaN(amount) || amount <= 0) return alert('أدخل عدد صحيح للإضافة.');

    const targetDays = appData.targetDays;
    const completed = appData.prayers[prayerId].completed;
    const remainingDays = targetDays - completed;

    if (amount > remainingDays) {
        alert(`لا يمكنك إضافة عدد يتجاوز المتبقي الكلي (${remainingDays})`);
        return;
    }

    appData.prayers[prayerId].completed += amount;
    inputField.value = ''; 
    showTables(); 
    saveDataToServer(); 
};

window.subtractProgress = function(prayerId) {
    const inputField = document.getElementById(`input-${prayerId}`);
    const amount = parseInt(inputField.value);
    if (isNaN(amount) || amount <= 0) return alert('أدخل عدد صحيح لإنقاصه.');

    const completed = appData.prayers[prayerId].completed;

    if (amount > completed) {
        alert(`لا يمكنك إنقاص عدد أكبر من الذي قضيته فعلياً (${completed})`);
        return;
    }

    appData.prayers[prayerId].completed -= amount;
    inputField.value = ''; 
    showTables(); 
    saveDataToServer(); 
};

// حفظ التحديثات في حساب المستخدم الخاص في Firebase
window.saveDataToServer = async function() {
    try {
        await fetch(`${BASE_URL}/${currentUser}/appData.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(appData)
        });
    } catch (error) {
        console.error("فشل في حفظ البيانات:", error);
    }
};