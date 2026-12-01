const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');
menuToggle?.addEventListener('click', () => {
  const open = mainNav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.main-nav a').forEach((link) => link.addEventListener('click', () => {
  mainNav?.classList.remove('is-open');
  menuToggle?.setAttribute('aria-expanded', 'false');
}));
function submitForm(event) {
  event.preventDefault();
  const form = event.target;
  const plan = new FormData(form).get('plan');
  const status = document.getElementById('form-status');
  status.textContent = 'Thanks — we’ll be in touch with a useful next step.';
  status.style.color = '#2d6d60';
  form.reset();
  const chosen = form.querySelector(`input[name="plan"][value="${plan}"]`);
  if (chosen) chosen.checked = true;
  const planField = document.getElementById('contact-plan');
  if (planField && plan) planField.value = plan;
  return false;
}
window.submitForm = submitForm;

const planCopy = {
  free: { title: "Start on Free.", lede: "Free is selected. One author, three active proposals, one template, and a client link." },
  foundation: { title: "Start on Foundation.", lede: "Foundation is selected. $29 a month for three authors, unlimited proposals, templates, and pricing rules." },
  studio: { title: "Start on Studio.", lede: "Studio is selected. $79 a month when reviews, ten authors, and more than one workspace are in use." },
};

const signupForm = document.getElementById("signup-form");
if (signupForm) {
  const requested = new URLSearchParams(location.search).get("plan");
  if (requested === "partner") location.replace("contact.html?plan=partner");
  const plan = planCopy[requested] ? requested : "foundation";
  const input = signupForm.querySelector(`input[name="plan"][value="${plan}"]`);
  if (input) input.checked = true;
  const copy = planCopy[plan];
  const title = document.getElementById("signup-title");
  const lede = document.getElementById("signup-lede");
  if (title) title.textContent = copy.title;
  if (lede) lede.textContent = copy.lede;
  signupForm.querySelectorAll('input[name="plan"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const next = planCopy[radio.value];
      if (!next) return;
      if (title) title.textContent = next.title;
      if (lede) lede.textContent = next.lede;
      const url = new URL(location.href);
      url.searchParams.set("plan", radio.value);
      history.replaceState(null, "", url);
    });
  });
}

const contactPlan = document.getElementById("contact-plan");
if (contactPlan) {
  const requested = new URLSearchParams(location.search).get("plan");
  if (requested === "partner") {
    contactPlan.value = "Partner";
    const message = document.getElementById("contact-message");
    if (message && !message.dataset.edited) message.value = "I’m interested in the Partner plan for a multi-team rollout.";
  }
}

const toolResults = document.getElementById('tool-results');
if (toolResults && typeof proposalTools !== 'undefined') {
  const search = document.getElementById('tool-search');
  const category = document.getElementById('tool-category');
  const operation = document.getElementById('tool-operation');
  const count = document.getElementById('tool-count');
  Object.keys(toolFamilies).forEach((family) => {
    const option = document.createElement('option'); option.value = family; option.textContent = family; category.appendChild(option);
  });
  const preset = new URLSearchParams(location.search).get("q");
  if (preset) search.value = preset;
  const render = () => {
    const term = search.value.trim().toLowerCase();
    const filtered = proposalTools.filter((tool) =>
      (!term || `${tool.name} ${tool.category} ${tool.description}`.toLowerCase().includes(term)) &&
      (category.value === 'all' || tool.category === category.value) &&
      (operation.value === 'all' || tool.operation === operation.value)
    );
    count.textContent = filtered.length;
    const grouped = filtered.reduce((groups, tool) => { (groups[tool.category] ||= []).push(tool); return groups; }, {});
    toolResults.innerHTML = Object.entries(grouped).map(([family, tools]) => `<section class="tool-group"><h3>${family}<span>${tools.length} tools</span></h3>${tools.map((tool) => `<div class="tool-item"><strong>${tool.name}</strong><small><b>${tool.operation}</b> · ${tool.description}</small></div>`).join('')}</section>`).join('') || '<p class="prose">No tools match that filter.</p>';
  };
  [search, category, operation].forEach((control) => control.addEventListener('input', render));
  render();
}
