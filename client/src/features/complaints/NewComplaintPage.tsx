import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { ComplaintForm } from './components/ComplaintForm';
import { ErrorState } from '../../components/ErrorState';
import { complaintApi, type ComplaintInput } from './complaintApi';
import { queryKeys } from './queryKeys';
export function NewComplaintPage() {
  const { session } = useAuth();
  const client = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({ mutationFn: (input: ComplaintInput) => complaintApi.create(input, session!.csrfToken), onSuccess: async () => { await client.invalidateQueries({ queryKey: queryKeys.all }); navigate('/dashboard'); } });
  return <div className="max-w-2xl space-y-6"><h1>New complaint</h1>{mutation.isError && <ErrorState error={mutation.error} />}<ComplaintForm busy={mutation.isPending} onSubmit={input => mutation.mutate(input)} /></div>;
}
