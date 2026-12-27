import { MemberDirectory } from '../features/members/components/MemberDirectory';
import { MemberMap } from '../features/members/map/MemberMap';

export function CommunityPage() {
  return (
    <>
      <MemberMap />
      <MemberDirectory />
    </>
  );
}
