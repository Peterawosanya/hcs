const form = document.querySelector('form');
const result = document.querySelector('[role="status"]');
const button = form.querySelector('button');
const flow = form.elements.flow;
const scenario = form.elements.scenario;

function updateScenarios() {
  const faceCheck = flow.value === 'face';
  scenario.querySelector('[value="mismatch"]').disabled = !faceCheck;
  if (!faceCheck && scenario.value === 'mismatch') scenario.value = 'found';
}

flow.addEventListener('change', updateScenarios);
updateScenarios();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  button.disabled = true;
  result.textContent = 'Running sandbox check…';
  try {
    const response = await fetch('/api/bytid/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: data.get('method'),
        flow: data.get('flow'),
        scenario: data.get('scenario'),
        consent: data.has('consent'),
      }),
    });
    const body = await response.json();
    result.textContent = response.ok ? 'Result: ' + body.status : body.error;
  } catch {
    result.textContent = 'Could not reach the local sandbox backend.';
  } finally {
    button.disabled = false;
  }
});
