import type { MockRequestConfig } from "@flowscope/shared";

interface Props {
  config: MockRequestConfig;
}

export default function MockRequestFields({ config }: Props) {
  const retry = config.retryPolicy;
  const simulation = config.failureSimulation;

  return (
    <>
      <label className="editor-field">
        HTTP Status Code
        <input
          className="editor-input"
          name="statusCode"
          type="number"
          defaultValue={config.statusCode}
        />
      </label>

      <label className="editor-field">
        Response JSON
        <textarea
          className="editor-input"
          name="response"
          defaultValue={JSON.stringify(config.response, null, 2)}
          spellCheck={false}
        />
      </label>

      <label className="editor-field">
        Timeout (ms)
        <input
          className="editor-input"
          name="timeoutMs"
          type="number"
          placeholder="No timeout"
          defaultValue={config.timeoutMs ?? ""}
        />
      </label>

      {/* Retry configuration */}

      <details className="editor-section">
        <summary>Retry Policy</summary>

        <div className="space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="enableRetry"
              defaultChecked={Boolean(retry)}
              className="accent-violet-500"
            />
            Enable retries
          </label>

          <label className="editor-field">
            Maximum Attempts
            <input
              className="editor-input"
              name="maxAttempts"
              type="number"
              defaultValue={retry?.maxAttempts ?? 3}
            />
          </label>

          <label className="editor-field">
            Initial Delay (ms)
            <input
              className="editor-input"
              name="initialDelayMs"
              type="number"
              defaultValue={retry?.initialDelayMs ?? 100}
            />
          </label>

          <label className="editor-field">
            Backoff Multiplier
            <input
              className="editor-input"
              name="backoffMultiplier"
              type="number"
              step="any"
              defaultValue={retry?.backoffMultiplier ?? 2}
            />
          </label>

          <label className="editor-field">
            Maximum Delay (ms)
            <input
              className="editor-input"
              name="maxDelayMs"
              type="number"
              defaultValue={retry?.maxDelayMs ?? 5000}
            />
          </label>
        </div>
      </details>

      {/* Failure simulation */}

      <details className="editor-section">
        <summary>Failure Simulation</summary>

        <div className="space-y-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="enableSimulation"
              defaultChecked={Boolean(simulation)}
              className="accent-violet-500"
            />
            Enable simulation
          </label>

          <label className="editor-field">
            Fail First Attempts
            <input
              className="editor-input"
              name="failFirstAttempts"
              type="number"
              defaultValue={simulation?.failFirstAttempts ?? 2}
            />
          </label>

          <label className="editor-field">
            Failure HTTP Status
            <input
              className="editor-input"
              name="failureStatusCode"
              type="number"
              defaultValue={simulation?.failureStatusCode ?? 503}
            />
          </label>

          <label className="editor-field">
            Simulated Latency (ms)
            <input
              className="editor-input"
              name="latencyMs"
              type="number"
              defaultValue={simulation?.latencyMs ?? 100}
            />
          </label>
        </div>
      </details>
    </>
  );
}
