
// إعداد الاتصال مع Supabase
const SUPABASE_URL = "https://kvxjnczktpxqhqawxjvj.supabase.co";

const SUPABASE_KEY = "sb_publishable_2AQFfevjb_t0wHX03T7__A_5i5YeQpy";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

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

// عرض النصوص بأمان
function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// تحديث حالة الاتصال
function setConnection(connected) {
  connectionStatus.textContent = connected
    ? "🟢 متصلين! قاعدة البيانات شغالة"
    : "🔴 ما عم نوصل للقاعدة";

  connectionStatus.className = connected
    ? "connection online"
    : "connection offline";
}

// جلب الطلاب من Supabase
async function getStudents() {
  try {
    const { data, error } = await db
      .from("students")
      .select("*");

    if (error) throw error;

    students = data || [];

    setConnection(true);
    updateStats();
    displayStudents();

  } catch (error) {
    setConnection(false);

    tableBody.innerHTML =
      '<tr><td colspan="6" class="center">فشل تحميل الطلاب.</td></tr>';

    const details = error?.message || String(error);

    showMessage("سبب الخطأ: " + details, "error");

    console.error("Supabase Error:", error);
  }
}

// حساب الإحصائيات
function updateStats() {
  const passed = students.filter(student =>
    Number(student.grade) >= PASSING_GRADE
  ).length;

  document.getElementById("totalCount").textContent = students.length;
  document.getElementById("passedCount").textContent = passed;
  document.getElementById("failedCount").textContent =
    students.length - passed;
}

// عرض الطلاب
function displayStudents() {
  const searchWord = searchInput.value.trim().toLowerCase();

  let shownStudents = students.filter(student =>
    String(student.name).toLowerCase().includes(searchWord)
  );

  if (passedOnly.checked) {
    shownStudents = shownStudents.filter(student =>
      Number(student.grade) >= PASSING_GRADE
    );
  }

  if (sortSelect.value === "low") {
    shownStudents.sort((a, b) =>
      Number(a.grade) - Number(b.grade)
    );
  } else if (sortSelect.value === "high") {
    shownStudents.sort((a, b) =>
      Number(b.grade) - Number(a.grade)
    );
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
          <button class="small-button edit"
            data-action="edit"
            data-id="${safeText(student.id)}">
            تعديل ✏️
          </button>

          <button class="small-button delete"
            data-action="delete"
            data-id="${safeText(student.id)}">
            حذف 🗑️
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

// تفريغ النموذج
function resetForm() {
  form.reset();
  studentIdInput.value = "";

  document.getElementById("formTitle").textContent =
    "➕ إضافة طالب جديد";

  saveButton.textContent = "💾 احفظ يا بطل";
  cancelButton.classList.add("hidden");
}

// إضافة طالب أو تعديل بياناته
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
    showMessage(
      "تأكد من المعلومات، والعلامة لازم تكون بين 0 و100.",
      "error"
    );
    return;
  }

  const id = studentIdInput.value;

  try {
    saveButton.disabled = true;

    let result;

    if (id) {
      // تعديل طالب موجود
      result = await db
        .from("students")
        .update(student)
        .eq("id", id);
    } else {
      // إضافة طالب جديد بمعرّف تلقائي
      student.id = crypto.randomUUID();

      result = await db
        .from("students")
        .insert([student]);
    }

    if (result.error) throw result.error;

    showMessage(
      id
        ? "تم تعديل الطالب بنجاح! 🎉"
        : "انضاف الطالب بنجاح! 🎉",
      "success"
    );

    resetForm();
    await getStudents();

  } catch (error) {
    showMessage("ما زبط الحفظ. تحقق من اتصال قاعدة البيانات.", "error");
    console.error(error);

  } finally {
    saveButton.disabled = false;
  }
});

// تجهيز بيانات الطالب للتعديل
function editStudent(id) {
  const student = students.find(item =>
    String(item.id) === String(id)
  );

  if (!student) return;

  studentIdInput.value = student.id;
  nameInput.value = student.name;
  ageInput.value = student.age;
  emailInput.value = student.email;
  gradeInput.value = student.grade;

  document.getElementById("formTitle").textContent =
    "✏️ تعديل بيانات الطالب";

  saveButton.textContent = "💾 احفظ التعديل";
  cancelButton.classList.remove("hidden");

  showMessage("عدّل المعلومات وبعدين احفظ.", "");
  form.scrollIntoView({ behavior: "smooth" });
}

// حذف طالب
async function deleteStudent(id) {
  const student = students.find(item =>
    String(item.id) === String(id)
  );

  if (!student) return;

  const sure = confirm(`متأكد بدك تحذف ${student.name}؟`);

  if (!sure) return;

  try {
    const { error } = await db
      .from("students")
      .delete()
      .eq("id", id);

    if (error) throw error;

    showMessage("انحذف الطالب. الله يوفقه 😂", "success");

    await getStudents();

  } catch (error) {
    showMessage("صار خطأ بالحذف. جرّب مرة تانية.", "error");
    console.error(error);
  }
}

// أزرار التعديل والحذف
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

// إلغاء التعديل
cancelButton.addEventListener("click", function() {
  resetForm();
  showMessage("خلص، لغينا التعديل.", "");
});

// تشغيل البرنامج
getStudents();
