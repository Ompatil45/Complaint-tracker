import { Link } from 'react-router-dom';
import { formatDate, label, type Complaint } from '../complaintApi';
import { StatusBadge } from './StatusBadge';
import { EmptyState } from '../../../components/EmptyState';
export function ComplaintTable({ rows }: { rows: Complaint[] }) {
  if (!rows.length) return <EmptyState />;
  return <div className="card !p-0"><table role="table" className="complaint-table"><caption className="sr-only">Complaints</caption><thead role="rowgroup"><tr role="row">{['Complaint', 'Room', 'Category', 'Priority', 'Status', 'Submitted'].map(title => <th role="columnheader" key={title} scope="col">{title}</th>)}</tr></thead>
    <tbody role="rowgroup">{rows.map(row => <tr role="row" key={row.id}>
      <td role="cell" data-label="Complaint"><Link to={`/complaints/${row.id}`} className="font-semibold">{row.title}</Link>{row.isOverdue && <span className="badge bg-red-50 text-red-900">Overdue</span>}</td>
      <td role="cell" data-label="Room">{row.roomNumberSnapshot}</td><td role="cell" data-label="Category">{label(row.category)}</td><td role="cell" data-label="Priority">{label(row.priority)}</td><td role="cell" data-label="Status"><StatusBadge status={row.status} /></td><td role="cell" data-label="Submitted">{formatDate(row.createdAt)}</td>
    </tr>)}</tbody></table></div>;
}