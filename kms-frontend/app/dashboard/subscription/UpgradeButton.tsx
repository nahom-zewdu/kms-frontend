export default function UpgradeButton() {
  return (
    <div className="space-y-2">
      <button type="button" disabled className="kms-btn-secondary w-full">
        Billing unavailable
      </button>
      <p className="text-xs leading-5 text-zinc-600">
        Self-serve upgrades are not enabled yet. Contact the KMS team for plan access.
      </p>
    </div>
  );
}
