export function openHelp(popover) {
  popover.wrapModal(
    "Champion Journal — Quick Guide",
    `
      <ul class="space-y-2 text-xs text-gray-11 list-disc pl-4">
        <li><strong class="text-gray-12">100% Client-Side:</strong> All trades, legs, notes, and calculations run locally in your browser and persist in <code>localStorage</code>.</li>
        <li><strong class="text-gray-12">Trades Page:</strong> Click any symbol to inspect legs, pyramid/exit, or add notes.</li>
        <li><strong class="text-gray-12">Position Manager:</strong> Click underlined <em>Current SL</em> or <em>CMP</em> values to update open risk and unrealised gains live.</li>
        <li><strong class="text-gray-12">LTP:</strong> Open the market quote tab, copy its JSON response, then paste and save it to use those LTPs across the journal.</li>
        <li><strong class="text-gray-12">Backup:</strong> Open the gear menu's JSON/Backup option to export or restore your database.</li>
      </ul>
    `,
  );
}
