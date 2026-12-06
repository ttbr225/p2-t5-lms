/** @file Reserves assessment/assignment action buttons for the upcoming team integration. */
import { LuPencil, LuTrash2 } from "react-icons/lu";

type Props = { kind: "assessment" | "assignment"; disabled: boolean };

/** Intentionally has no click handlers, navigation, or storage writes until the owning feature is connected. */
export default function ExternalContentActions({ kind, disabled }: Props) {
  const hint = `${kind === "assessment" ? "Assessment" : "Assignment"} tools will be connected after the team changes are merged.`;
  return (
    <>
      <button
        type="button"
        className="learning-button learning-button--secondary learning-button--small learning-button--row-action"
        disabled={disabled}
        title={hint}
      >
        <LuPencil aria-hidden="true" />
        Edit
      </button>
      <button
        type="button"
        className="learning-button learning-button--secondary learning-button--small learning-button--row-action"
        disabled={disabled}
        title={hint}
      >
        Move
      </button>
      <button
        type="button"
        className="learning-button learning-button--danger learning-button--small learning-button--row-action"
        disabled={disabled}
        title={hint}
      >
        <LuTrash2 aria-hidden="true" />
        Delete {kind}
      </button>
    </>
  );
}
