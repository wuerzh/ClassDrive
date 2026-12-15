<template>
  <div class="login-page">
    <aside class="login-hero" aria-hidden="true">
      <div class="login-hero__glow login-hero__glow--one"></div>
      <div class="login-hero__glow login-hero__glow--two"></div>
      <div class="login-hero__content">
        <span class="login-hero__badge">局域网课堂工作台</span>
        <h2 class="login-hero__title">让资料分发与作业收发<br />像本地文件夹一样顺手</h2>
        <p class="login-hero__description">
          ClassDrive 将课堂资料、班级空间、作业提交与批改统计集中到一个轻量入口，无需安装客户端，打开浏览器即可使用。
        </p>
        <ul class="login-hero__features">
          <li>
            <span class="login-hero__feature-index">01</span>
            <div>
              <strong>资料分区管理</strong>
              <small>老师资料、公共资料、班级资料清晰隔离，支持预览、在线编辑与安全分享。</small>
            </div>
          </li>
          <li>
            <span class="login-hero__feature-index">02</span>
            <div>
              <strong>作业全流程闭环</strong>
              <small>发布作业、保留目录层级提交、在线批改与未交名单一键导出。</small>
            </div>
          </li>
          <li>
            <span class="login-hero__feature-index">03</span>
            <div>
              <strong>单文件轻量部署</strong>
              <small>单可执行文件 + 本地数据目录，机房局域网即开即用。</small>
            </div>
          </li>
        </ul>
      </div>
    </aside>

    <section class="login-card">
      <div class="login-card__brand">
        <img class="login-card__brand-logo" src="/logo.svg" alt="ClassDrive" data-testid="app-brand-logo" />
        <div class="login-card__eyebrow">ClassDrive</div>
      </div>
      <h1>{{ activeRole === "teacher" ? "老师登录" : "学生登录" }}</h1>

      <div class="login-tabs" role="tablist" aria-label="登录角色">
        <button
          :class="['login-tab', { 'is-active': activeRole === 'teacher' }]"
          type="button"
          role="tab"
          :aria-selected="activeRole === 'teacher'"
          data-testid="login-tab-teacher"
          @click="selectRole('teacher')"
        >
          教师登录
        </button>
        <button
          :class="['login-tab', { 'is-active': activeRole === 'student' }]"
          type="button"
          role="tab"
          :aria-selected="activeRole === 'student'"
          data-testid="login-tab-student"
          @click="selectRole('student')"
        >
          学生登录
        </button>
      </div>

      <form v-if="activeRole === 'teacher'" @submit.prevent="submitTeacher">
        <label class="field">
          <span>账号</span>
          <input v-model="username" data-testid="teacher-login-username" autocomplete="username" />
        </label>

        <label class="field">
          <span>密码</span>
          <div class="login-password-field">
            <input
              v-model="password"
              data-testid="teacher-login-password"
              :type="showTeacherPassword ? 'text' : 'password'"
              autocomplete="current-password"
            />
            <button
              class="login-password-toggle"
              type="button"
              data-testid="teacher-login-password-toggle"
              :aria-label="showTeacherPassword ? '隐藏密码' : '显示密码'"
              @click="showTeacherPassword = !showTeacherPassword"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 5C6.8 5 2.4 8.1 1 12c1.4 3.9 5.8 7 11 7s9.6-3.1 11-7c-1.4-3.9-5.8-7-11-7Zm0 11.2A4.2 4.2 0 1 1 12 7.8a4.2 4.2 0 0 1 0 8.4Zm0-6.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
        </label>

        <p v-if="teacherErrorText" class="form-error">{{ teacherErrorText }}</p>

        <button
          class="button button--primary button--wide"
          type="submit"
          :disabled="teacherSubmitting"
          data-testid="teacher-login-submit"
        >
          {{ teacherSubmitting ? "登录中..." : "登录" }}
        </button>
      </form>

      <form v-else @submit.prevent="submitStudent">
        <label class="field">
          <span>学号</span>
          <input v-model="studentNo" data-testid="student-login-no" autocomplete="username" />
        </label>

        <label class="field">
          <span>密码</span>
          <div class="login-password-field">
            <input
              v-model="studentPassword"
              data-testid="student-login-password"
              :type="showStudentPassword ? 'text' : 'password'"
              autocomplete="current-password"
            />
            <button
              class="login-password-toggle"
              type="button"
              data-testid="student-login-password-toggle"
              :aria-label="showStudentPassword ? '隐藏密码' : '显示密码'"
              @click="showStudentPassword = !showStudentPassword"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 5C6.8 5 2.4 8.1 1 12c1.4 3.9 5.8 7 11 7s9.6-3.1 11-7c-1.4-3.9-5.8-7-11-7Zm0 11.2A4.2 4.2 0 1 1 12 7.8a4.2 4.2 0 0 1 0 8.4Zm0-6.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
        </label>

        <p v-if="studentErrorText" class="form-error">{{ studentErrorText }}</p>

        <button
          class="button button--primary button--wide"
          type="submit"
          :disabled="studentSubmitting"
          data-testid="student-login-submit"
        >
          {{ studentSubmitting ? "登录中..." : "登录" }}
        </button>
        <RouterLink class="text-button" to="/student/activate">首次使用先激活</RouterLink>
      </form>

      <footer class="login-card__footer" data-testid="login-footer">
        <span>Author: <a
            href="https://github.com/wuerzh/ClassDrive"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="app-author-link"
          >wuerzh</a> | Ver: 1.10 | WX/QQ: 709868663</span>
      </footer>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ApiError } from "@/api/client";
import { useAuthStore } from "@/stores/auth";
import { useStudentAuthStore } from "@/stores/student-auth";

type LoginRole = "teacher" | "student";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const studentAuthStore = useStudentAuthStore();

const activeRole = ref<LoginRole>(route.path === "/student/login" ? "student" : "teacher");
const username = ref("");
const password = ref("");
const teacherErrorText = ref("");
const showTeacherPassword = ref(false);
const teacherSubmitting = ref(false);
const studentNo = ref("");
const studentPassword = ref("");
const studentErrorText = ref("");
const showStudentPassword = ref(false);
const studentSubmitting = ref(false);

function selectRole(role: LoginRole) {
  activeRole.value = role;
  teacherErrorText.value = "";
  studentErrorText.value = "";

  if (role === "teacher" && route.path === "/student/login") {
    void router.replace("/");
  }
}

async function submitTeacher() {
  if (teacherSubmitting.value) {
    return;
  }
  teacherErrorText.value = "";
  teacherSubmitting.value = true;
  try {
    await authStore.login(username.value, password.value);
    await router.push("/files/library");
  } catch (error) {
    teacherErrorText.value = error instanceof ApiError ? error.message : "登录失败";
  } finally {
    teacherSubmitting.value = false;
  }
}

async function submitStudent() {
  if (studentSubmitting.value) {
    return;
  }
  studentErrorText.value = "";
  studentSubmitting.value = true;
  try {
    await studentAuthStore.login(studentNo.value, studentPassword.value);
    await router.push(studentAuthStore.user?.mustChangePassword === true ? "/student/change-password" : "/student/assignments");
  } catch (error) {
    studentErrorText.value = error instanceof ApiError ? error.message : "登录失败";
  } finally {
    studentSubmitting.value = false;
  }
}
</script>

<style scoped>
.login-page {
  grid-template-columns: minmax(0, 1.08fr) minmax(360px, 440px);
  gap: clamp(24px, 5vw, 72px);
  align-items: center;
  justify-content: center;
  max-width: 1180px;
  margin: 0 auto;
  padding: clamp(20px, 4vw, 48px);
}

.login-hero {
  position: relative;
  overflow: hidden;
  padding: clamp(28px, 4vw, 52px);
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 32px;
  background:
    linear-gradient(145deg, rgba(15, 76, 129, 0.94), rgba(15, 118, 110, 0.92) 58%, rgba(29, 78, 216, 0.94));
  color: #f8fbff;
  box-shadow: 0 32px 70px rgba(15, 60, 110, 0.26);
  isolation: isolate;
}

:global(:root.dark) .login-hero {
  border-color: rgba(125, 211, 252, 0.18);
  background:
    linear-gradient(145deg, rgba(13, 45, 84, 0.96), rgba(11, 74, 72, 0.95) 58%, rgba(23, 52, 115, 0.96));
  box-shadow: 0 32px 70px rgba(2, 8, 20, 0.48);
}

.login-hero__glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(12px);
  opacity: 0.35;
  z-index: -1;
}

.login-hero__glow--one {
  width: 320px;
  height: 320px;
  top: -120px;
  right: -90px;
  background: radial-gradient(circle, rgba(125, 211, 252, 0.85), transparent 68%);
}

.login-hero__glow--two {
  width: 280px;
  height: 280px;
  bottom: -110px;
  left: -70px;
  background: radial-gradient(circle, rgba(94, 234, 212, 0.65), transparent 68%);
}

.login-hero__content {
  position: relative;
  display: grid;
  gap: 18px;
}

.login-hero__badge {
  width: fit-content;
  padding: 6px 12px;
  border: 1px solid rgba(255, 255, 255, 0.32);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.login-hero__title {
  margin: 0;
  font-size: clamp(1.6rem, 2.8vw, 2.25rem);
  line-height: 1.26;
  letter-spacing: -0.02em;
}

.login-hero__description {
  margin: 0;
  max-width: 46ch;
  color: rgba(240, 249, 255, 0.86);
  line-height: 1.7;
}

.login-hero__features {
  list-style: none;
  display: grid;
  gap: 14px;
  margin: 6px 0 0;
  padding: 0;
}

.login-hero__features li {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.09);
  backdrop-filter: blur(4px);
}

.login-hero__feature-index {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.18);
  font-size: 0.76rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.login-hero__features strong {
  display: block;
  margin-bottom: 2px;
  font-size: 0.94rem;
}

.login-hero__features small {
  display: block;
  color: rgba(240, 249, 255, 0.78);
  font-size: 0.8rem;
  line-height: 1.55;
}

.login-card {
  width: 100%;
  border-radius: 28px;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.12);
  backdrop-filter: blur(16px);
}

:global(:root.dark) .login-card {
  box-shadow: 0 24px 60px rgba(2, 8, 20, 0.4);
}

.login-card h1 {
  margin: 4px 0 0;
  font-size: 1.42rem;
  letter-spacing: -0.02em;
  text-align: center;
  color: var(--text-primary);
}

.login-card .field {
  gap: 7px;
}

.login-card .field > span {
  color: var(--text-secondary);
  font-size: 0.84rem;
  font-weight: 600;
}

.login-card .field input {
  min-height: 44px;
  border-radius: 14px;
  padding: 10px 12px;
  font-size: 0.95rem;
}

.login-card .login-tabs {
  margin-top: 16px;
  padding: 4px;
  background: color-mix(in srgb, var(--bg-muted) 74%, transparent);
}

.login-card .login-tab {
  min-height: 38px;
  border-radius: 999px;
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.login-card .login-tab.is-active {
  background: linear-gradient(135deg, var(--accent-primary), #2563eb);
  box-shadow: 0 8px 18px rgba(29, 78, 216, 0.22);
}

.login-card .button--wide {
  min-height: 44px;
  margin-top: 20px;
  border-radius: 14px;
  font-size: 0.95rem;
}

@media (max-width: 900px) {
  .login-page {
    grid-template-columns: minmax(0, 460px);
    padding: 20px;
  }

  .login-hero {
    display: none;
  }
}

.login-password-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
}

.login-password-field input {
  min-width: 0;
}

.login-password-toggle {
  width: 44px;
  min-width: 44px;
  min-height: 44px;
  border: 1px solid var(--border-soft);
  border-radius: 16px;
  background: var(--bg-surface);
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.login-password-toggle svg {
  width: 18px;
  height: 18px;
}

.login-card__footer {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--border-soft);
  display: grid;
  gap: 4px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
}

.login-card__footer a {
  color: var(--accent-strong);
  font-weight: 700;
  text-decoration-line: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.login-card__footer a:hover {
  color: var(--accent);
}
</style>
