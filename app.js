// رابط ملف الطلاب على JSON Server
const API_URL = "http://localhost:3000/students";
const PASSING_GRADE = 50;

// نمسك العناصر اللي بدنا نستخدمها من الصفحة
const form = document.getElementById("studentForm");
const studentIdInput = document.getElementById("studentId");
const nameInput = document.getElementById("name");
const ageInput = document.getElementById("age");
const emailInput = document.getElementById("email");
const gradeInput = document.getElementById("grade");
const tableBody = document.getElementById("studentsTable");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const passedOnly = document.getElementById("passedOnly");
const emptyMessage = document.getElementById("emptyMessage");
const message = document.getElementById("message");
const connectionStatus = document.getElementById("connectionStatus");
const saveButton = document.getElementById("saveButton");
const cancelButton = document.getElementById("cancelButton");

let students = [];

// رسالة صغيرة للمستخدم
function showMessage(text, type = "") {
  message.textContent = text;
  message.className = `message ${type}`;
}

// حتى نعرض النصوص بأمان داخل الجدول
function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// نحدّث حالة الاتصال
function setConnection(connected) {
  connectionStatus.textContent = connected
    ? "🟢 متصلين! قاعدة البيانات شغالة"
    : "🔴 ما عم نوصل للقاعدة، شغّل السيرفر";
  connectionStatus.className = connected
    ? "connection online"
    : "connection offline";
}

// نجيب الطلاب من JSON Server
async function getStudents() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error("صار خطأ بتحميل الطلاب");
    }

    students = await response.json();
    setConnection(true);
    updateStats();
    displayStudents();
  } catch (error) {
    setConnection(false);
    tableBody.innerHTML =
      '<tr><td colspan="6" class="center">ما قدرنا نجيب الطلاب. تأكد إن JSON Server شغال على المنفذ 3000.</td></tr>';
    showMessage("افتح Terminal وشغّل: npm.cmd run server", "error");
    console.error(error);
  }
}

// نحسب عدد الطلاب والناجحين والراسبين
function updateStats() {
  const passed = students.filter(student =>
    Number(student.grade) >= PASSING_GRADE
  ).length;

  document.getElementById("totalCount").textContent = students.length;
  document.getElementById("passedCount").textContent = passed;
  document.getElementById("failedCount").textContent = students.length - passed;
}

// نعرض الطلاب بالجدول
function displayStudents() {
  const searchWord = searchInput.value.trim().toLowerCase();

  let shownStudents = students.filter(student =>
    String(student.name).toLowerCase().includes(searchWord)
  );

  // إذا فعلنا الخيار، منعرض الناجحين بس
  if (passedOnly.checked) {
    shownStudents = shownStudents.filter(student =>
      Number(student.grade) >= PASSING_GRADE
    );
  }

  // ترتيب العلامات
  if (sortSelect.value === "low") {
    shownStudents.sort((a, b) => Number(a.grade) - Number(b.grade));
  } else if (sortSelect.value === "high") {
    shownStudents.sort((a, b) => Number(b.grade) - Number(a.grade));
  }

  if (shownStudents.length === 0) {
    tableBody.innerHTML = "";
    emptyMessage.classList.remove("hidden");
    return;
  }

  emptyMessage.classList.add("hidden");

  tableBody.innerHTML = shownStudents.map(student => {
    const passed = Number(student.grade) >= PASSING_GRADE;

    return `
      <tr>
        <td>${safeText(student.name)}</td>
        <td>${safeText(student.age)}</td>
        <td dir="ltr">${safeText(student.email)}</td>
        <td>${safeText(student.grade)} / 100</td>
        <td>
          <span class="status ${passed ? "passed" : "failed"}">
            ${passed ? "ناجح 😎" : "بدها دراسة 😂"}
          </span>
        </td>
        <td>
          <button class="small-button edit" data-action="edit" data-id="${safeText(student.id)}">تعديل ✏️</button>
          <button class="small-button delete" data-action="delete" data-id="${safeText(student.id)}">حذف 🗑️</button>
        </td>
      </tr>
    `;
  }).join("");
}

// نفرغ النموذج بعد الحفظ أو الإلغاء
function resetForm() {
  form.reset();
  studentIdInput.value = "";
  document.getElementById("formTitle").textContent = "➕ إضافة طالب جديد";
  saveButton.textContent = "💾 احفظ يا بطل";
  cancelButton.classList.add("hidden");
}

// إضافة طالب أو حفظ التعديلات
form.addEventListener("submit", async function(event) {
  event.preventDefault();

  const student = {
    name: nameInput.value.trim(),
    age: Number(ageInput.value),
    email: emailInput.value.trim(),
    grade: Number(gradeInput.value)
  };

  if (
    !student.name ||
    !student.email ||
    !Number.isInteger(student.age) ||
    student.age < 1 ||
    student.age > 120 ||
    !Number.isFinite(student.grade) ||
    student.grade < 0 ||
    student.grade > 100
  ) {
    showMessage("تأكد من المعلومات، والعلامة لازم تكون بين 0 و100.", "error");
    return;
  }

  const id = studentIdInput.value;
  const url = id ? `${API_URL}/${encodeURIComponent(id)}` : API_URL;
  const method = id ? "PUT" : "POST";

  try {
    saveButton.disabled = true;

    const response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(student)
    });

    if (!response.ok) {
      throw new Error("ما انحفظ الطالب");
    }

    showMessage(
      id ? "تم تعديل الطالب، إن شاء الله العلامة تعلى 😂" : "انضاف الطالب بنجاح! أهلاً بالوافد الجديد 🎉",
      "success"
    );

    resetForm();
    await getStudents();
  } catch (error) {
    showMessage("ما زبط الحفظ. تأكد إن السيرفر شغال.", "error");
    console.error(error);
  } finally {
    saveButton.disabled = false;
  }
});

// نجيب بيانات الطالب على النموذج حتى نعدلها
function editStudent(id) {
  const student = students.find(item => String(item.id) === String(id));
  if (!student) return;

  studentIdInput.value = student.id;
  nameInput.value = student.name;
  ageInput.value = student.age;
  emailInput.value = student.email;
  gradeInput.value = student.grade;

  document.getElementById("formTitle").textContent = "✏️ تعديل بيانات الطالب";
  saveButton.textContent = "💾 احفظ التعديل";
  cancelButton.classList.remove("hidden");

  showMessage("عدّل المعلومات وبعدين احفظ.", "");
  form.scrollIntoView({ behavior: "smooth" });
}

// حذف طالب
async function deleteStudent(id) {
  const student = students.find(item => String(item.id) === String(id));
  if (!student) return;

  const sure = confirm(`متأكد بدك تحذف ${student.name}؟`);
  if (!sure) return;

  try {
    const response = await fetch(
      `${API_URL}/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );

    if (!response.ok) {
      throw new Error("ما انحذف الطالب");
    }

    showMessage("انحذف الطالب. الله يوفقه 😂", "success");
    await getStudents();
  } catch (error) {
    showMessage("صار خطأ بالحذف. جرّب مرة تانية.", "error");
    console.error(error);
  }
}

// أزرار التعديل والحذف داخل الجدول
tableBody.addEventListener("click", function(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;

  if (button.dataset.action === "edit") {
    editStudent(id);
  }

  if (button.dataset.action === "delete") {
    deleteStudent(id);
  }
});

// البحث والترتيب والفلترة
searchInput.addEventListener("input", displayStudents);
sortSelect.addEventListener("change", displayStudents);
passedOnly.addEventListener("change", displayStudents);

cancelButton.addEventListener("click", function() {
  resetForm();
  showMessage("خلص، لغينا التعديل.", "");
});

// أول ما تفتح الصفحة، منجيب الطلاب
getStudents();
