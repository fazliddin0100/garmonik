import re

def update_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # QueueLivePanel updates
    if 'QueueLivePanel.tsx' in filepath:
        content = content.replace(
            '<div className="overflow-x-auto">',
            '<div className="overflow-x-auto rounded-2xl border border-slate-200/60 bg-white shadow-sm ring-1 ring-slate-900/5">'
        )
        content = content.replace(
            '<TableRow className="border-slate-200/80 hover:bg-transparent">',
            '<TableRow className="border-b border-slate-200/60 bg-slate-50/80 hover:bg-slate-50/80">'
        )
        
        # update row classes
        old_classes = "'cursor-pointer border-slate-100 text-sm text-slate-700 transition-colors hover:bg-violet-50/80 focus-visible:bg-violet-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400'"
        new_classes = "'group cursor-pointer border-b border-slate-100 text-sm transition-colors hover:bg-indigo-50/50 focus-visible:bg-indigo-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400'"
        content = content.replace(old_classes, new_classes)
        
        # upgrade fullName cell to include an avatar circle
        # we need to be careful. The original is:
        # <TableCell className="min-w-[260px] font-medium">
        #   <div className="flex items-center gap-2">
        #     <span>{row.fullName}</span>
        
        pattern_name = r'<TableCell className="min-w-\[260px\] font-medium">\s*<div className="flex items-center gap-2">\s*<span>\{row\.fullName\}</span>'
        replacement_name = r'''<TableCell className="min-w-[260px]">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 font-bold text-indigo-700 group-hover:bg-indigo-200 transition-colors">
                        {row.fullName.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-semibold text-slate-800">{row.fullName}</span>'''
        content = re.sub(pattern_name, replacement_name, content)
        
        # update badges
        content = content.replace(
            '<span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">',
            '<span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-600/20">'
        )

        # upgrade NativeSelect
        content = content.replace(
            '<NativeSelect',
            '<NativeSelect\n                        className="w-full max-w-[220px] rounded-xl border-slate-200/80 bg-slate-50 shadow-xs focus:ring-indigo-500"'
        )
        # remove duplicate className if it exists
        content = re.sub(r'<NativeSelect\n\s*className="[^"]+"\n\s*size="sm"\n\s*className="w-full max-w-\[220px\]"', r'<NativeSelect\n                        size="sm"\n                        className="w-full max-w-[220px] rounded-xl border-slate-200/80 bg-slate-50 shadow-xs hover:bg-white focus:ring-indigo-500"', content)

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

update_file('components/queue/QueueLivePanel.tsx')
