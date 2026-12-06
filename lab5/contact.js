"use strict";

class ContactRequest {
  constructor(name, email, topic, message, consent) {
    this.name = name;
    this.email = email;
    this.topic = topic;
    this.message = message;
    this.consent = consent;
    this.createdAt = new Date().toISOString();
  }

  printToConsole() {
    console.group("%c📨 Новое обращение — ContactRequest", "font-weight: bold; font-size: 14px;");
    console.table({
      "Имя": this.name,
      "Email": this.email,
      "Тема": this.topic,
      "Сообщение": this.message,
      "Согласие": this.consent ? "Да" : "Нет",
      "Создано (UTC)": this.createdAt
    });
    console.log("Экземпляр класса:", this);
    console.groupEnd();
  }

  toJSON() {
    return {
      name: this.name,
      email: this.email,
      topic: this.topic,
      message: this.message,
      consent: this.consent,
      createdAt: this.createdAt
    };
  }
}

const form = document.querySelector("#contact-form");
const fields = [...form.querySelectorAll("input, select, textarea")];
const feedback = document.querySelector("#contact-feedback");
const submitButton = document.querySelector("#contact-submit");

form.noValidate = true;

function getFieldError(field) {
  const value = field.value.trim();
  switch (field.name) {
    case "name":
      if (!value) return "Введи имя.";
      if (value.length < field.minLength || value.length > field.maxLength) {
        return "Имя должно быть длиной от 2 до 80 символов.";
      }
      break;
    case "email":
      if (!value) return "Введи электронную почту.";
      if (field.validity.typeMismatch || value.length > field.maxLength) {
        return "Проверь адрес электронной почты.";
      }
      break;
    case "topic":
      if (!value) return "Выбери тему.";
      break;
    case "message":
      if (!value) return "Введи сообщение.";
      if (value.length < field.minLength || value.length > field.maxLength) {
        return "Сообщение должно быть длиной от 5 до 2000 символов.";
      }
      break;
    case "consent":
      if (!field.checked) return "Отметь согласие для отправки сообщения.";
      break;
  }
  return "";
}

function validateField(field) {
  const message = getFieldError(field);
  const error = document.getElementById(field.id + "-error");
  if (error.textContent !== message) error.textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
  return message === "";
}

function showFeedback(state, message) {
  feedback.dataset.state = state;
  feedback.textContent = message;
}

for (const field of fields) {
  const eventName = field.type === "checkbox" || field.tagName === "SELECT" ? "change" : "input";
  field.addEventListener(eventName, () => {
    showFeedback("", "");
    validateField(field);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  showFeedback("", "");
  const invalidFields = fields.filter((field) => !validateField(field));
  if (invalidFields.length) {
    invalidFields[0].focus();
    return;
  }

  const values = new FormData(form);
  const request = new ContactRequest(
    values.get("name").trim(),
    values.get("email").trim(),
    values.get("topic"),
    values.get("message").trim(),
    values.get("consent") === "yes"
  );

  request.printToConsole();
  submitButton.disabled = true;
  fields.forEach((field) => { field.disabled = true; });
  showFeedback("", "Отправка сообщения…");

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) {
      showFeedback("error", "Сервер не принял сообщение. Попробуй ещё раз.");
      return;
    }

    form.reset();
    showFeedback("success", "Форма отправлена.");
  } catch {
    showFeedback("error", "Не удалось связаться с сервером. Попробуй ещё раз.");
  } finally {
    submitButton.disabled = false;
    fields.forEach((field) => { field.disabled = false; });
  }
});
