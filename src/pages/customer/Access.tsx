import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Progress, MenuLink } from './UI';

const flows = {
  register: [
    'Create an account',
    'Confirm your phone number',
    'Enter the code sent by SMS',
    'Create a personal PIN',
  ],
  login: ['Sign in', 'Confirm your phone number', 'Enter your PIN'],
  recovery: [
    'Recover access',
    'Confirm your phone number',
    'Check your recovery code',
    'Choose a new PIN',
  ],
  passkey: [
    'Use a passkey',
    'Choose this device',
    'Confirm using your device screen lock',
  ],
  identity: [
    'Verify your identity',
    'Choose a verification method',
    'Check the details you’ll share',
    'Review the request',
  ],
  face: [
    'Optional face check',
    'Review how your image would be used',
    'Centre your face in the frame',
    'Review your capture',
  ],
};
type Flow = keyof typeof flows;

/** No credential input, camera, browser passkey call or change to session state. */
export default function Access() {
  const [query] = useSearchParams();
  const flow = query.get('flow') as Flow;
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState('NIN');
  const paths = Object.keys(flows) as Flow[];
  if (!paths.includes(flow))
    return (
      <div className="narrow">
        <p>Explore a sample journey without entering personal details.</p>
        {paths.map((f) => (
          <MenuLink key={f} to={'/app/access?flow=' + f}>
            {flows[f][0]}
          </MenuLink>
        ))}
      </div>
    );
  const steps = flows[flow];
  const complete = step >= steps.length;
  return (
    <div className="narrow stack">
      <p>Preview only · No data will be submitted.</p>
      <h2>{steps[0]}</h2>
      <Progress
        label="Progress"
        value={Math.min(step, steps.length - 1)}
        max={steps.length - 1}
      />
      <div aria-live="polite">
        {complete ? (
          <p>
            Preview finished. Your account and verification status haven’t
            changed.
          </p>
        ) : (
          <>
            <small>
              Step {step} of {steps.length - 1}
            </small>
            <h2>{steps[step]}</h2>
          </>
        )}
      </div>
      {!complete &&
        flow === 'identity' &&
        (step === 1 ? (
          <label>
            Proof of identity
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option>NIN</option>
              <option>BVN</option>
            </select>
          </label>
        ) : (
          <p>{method} · •••••••0123 · Sample details</p>
        ))}
      {!complete && flow === 'face' && (
        <p>Optional security check. The camera stays off in this preview.</p>
      )}
      {!complete && steps[step].includes('phone') && (
        <p>Sample phone · +234 ••• ••• 0123</p>
      )}
      {complete ? (
        <Link className="primary" to="/app">
          Return to Home
        </Link>
      ) : (
        <button className="primary" onClick={() => setStep(step + 1)}>
          {step === steps.length - 1 ? 'Finish preview' : 'Continue'}
        </button>
      )}
      {step > 1 && (
        <button className="soft" onClick={() => setStep(step - 1)}>
          Back
        </button>
      )}
      <Link className="accent" to="/app/access" onClick={() => setStep(1)}>
        Other options
      </Link>
    </div>
  );
}
