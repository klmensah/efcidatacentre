import SermonClientPage from './sermon-client-page';

export default function SermonsPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-headline font-bold">Sermon Logging</h1>
      <SermonClientPage />
    </div>
  );
}
