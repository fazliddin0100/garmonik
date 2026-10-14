import re

def update_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # ClinicalPatientsPanel updates
    if 'ClinicalPatientsPanel.tsx' in filepath:
        content = re.sub(r'className=\{inline-flex.*?\s+\}', r'className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide ${statusClass}`}', content)

    # QueueLivePanel updates
    if 'QueueLivePanel.tsx' in filepath:
        # Fix NativeSelect replacement issue
        content = content.replace(
            '<NativeSelect\n                        className="w-full max-w-[220px] rounded-xl border-slate-200/80 bg-slate-50 shadow-xs focus:ring-indigo-500"Option',
            '<NativeSelectOption'
        )

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

update_file('components/patients/ClinicalPatientsPanel.tsx')
update_file('components/queue/QueueLivePanel.tsx')
