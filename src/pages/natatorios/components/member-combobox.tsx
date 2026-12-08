import type { NatatoriosMemberLookup } from '@/types/natatorios'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'

interface MemberRemoteComboboxProps {
  slug: string
  value: string
  selectedMember?: Pick<NatatoriosMemberLookup, 'id' | 'fullName' | 'dni'> | null
  onSelect: (member: NatatoriosMemberLookup | undefined) => void
  placeholder?: string
  className?: string
  disabled?: boolean
}

export function MemberRemoteCombobox({
  slug,
  value,
  selectedMember,
  onSelect,
  placeholder = 'Buscar socio...',
  className,
  disabled,
}: MemberRemoteComboboxProps) {
  return (
    <RemoteCombobox
      value={value}
      onValueChange={(next) => {
        if (!next) onSelect(undefined)
      }}
      onSelectOption={(option) => {
        const member = option?.data as NatatoriosMemberLookup | undefined
        if (member) onSelect(member)
      }}
      selectedOption={
        selectedMember
          ? {
              value: selectedMember.id,
              label: selectedMember.fullName,
              description: `DNI ${selectedMember.dni}`,
            }
          : null
      }
      remoteKey={`members:${slug}`}
      fetchPage={(search, page) => remoteLookups.members(slug, search, page)}
      placeholder={placeholder}
      searchPlaceholder="Nombre, DNI, email..."
      className={className}
      disabled={disabled}
    />
  )
}
