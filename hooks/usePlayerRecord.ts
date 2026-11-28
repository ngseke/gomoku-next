import { useQuery } from '@tanstack/react-query'
import { useAxios } from '@/hooks/useAxios'
import { type PlayerRecord as TPlayerRecord } from '@/types/PlayerRecord'
import { usePlayer } from '@/hooks/usePlayer'
import { type Nullish } from '@/types/Nullish'

export function usePlayerRecord ({ playerId }: { playerId?: Nullish<string> }) {
  const axios = useAxios()
  const { player } = usePlayer()

  const {
    isPending: isRecordPending, data: record,
  } = useQuery<TPlayerRecord>({
    queryKey: ['playerRecord', playerId],
    queryFn: async () => (
      await axios.get(`/api/player/record/${playerId as string}`)
    ).data,
    enabled: Boolean(player) && Boolean(playerId),
  })

  return {
    record,
    isRecordPending,
  }
}
