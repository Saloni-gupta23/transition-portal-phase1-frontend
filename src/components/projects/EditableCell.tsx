// import { Pencil } from "lucide-react";

// interface EditableCellProps {
//   value: string | number | undefined;
//   onEdit: () => void;
//   className: string;
// }

// export function EditableCell({ value, onEdit, className }: EditableCellProps) {
//   return (
//     <td className={className}>
//       <div className="flex items-start justify-between gap-2">
//         <span>{value}</span>
//         <button
//           type="button"
//           onClick={onEdit}
//           className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
//           aria-label="Edit cell"
//         >
//           <Pencil className="h-3.5 w-3.5" />
//         </button>
//       </div>
//     </td>
//   );
// }

//! WITHOUT EDIT:

// components/projects/EditableCell.tsx

interface EditableCellProps {
  value: string | number | undefined;
  onEdit: () => void;
  className?: string;
}

export function EditableCell({ value, className }: EditableCellProps) {
  return (
    <td className={className}>
      <span>{value}</span>
    </td>
  );
}
