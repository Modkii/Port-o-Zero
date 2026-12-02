import { StyleSheet, View } from 'react-native';
import { ArrowLeftRight, BadgeCheck, Bell, DoorOpen, Luggage, MapPin } from 'lucide-react-native';
import { cores } from '../theme/tokens';

/** Icone e cor de cada tipo de aviso. */
export const estiloAviso = {
  CHECKIN: { icone: MapPin, cor: cores.primaria, fundo: 'rgba(91,46,230,0.12)' },
  PLATAFORMA_ALTERADA: { icone: ArrowLeftRight, cor: cores.alerta, fundo: 'rgba(184,110,0,0.14)' },
  EMBARQUE_ABERTO: { icone: DoorOpen, cor: cores.sucesso, fundo: 'rgba(18,161,80,0.14)' },
  EMBARCADO: { icone: BadgeCheck, cor: cores.sucesso, fundo: 'rgba(18,161,80,0.14)' },
  BAGAGEM: { icone: Luggage, cor: '#0E8F86', fundo: 'rgba(31,195,178,0.16)' },
};

export default function IconeAviso({ tipo, tamanho = 40 }) {
  const e = estiloAviso[tipo] || { icone: Bell, cor: cores.texto2, fundo: 'rgba(23,18,43,0.06)' };
  const Icone = e.icone;
  return (
    <View style={[styles.circulo, { width: tamanho, height: tamanho, borderRadius: tamanho / 2, backgroundColor: e.fundo }]}>
      <Icone size={tamanho * 0.5} color={e.cor} strokeWidth={2.3} />
    </View>
  );
}

const styles = StyleSheet.create({
  circulo: { alignItems: 'center', justifyContent: 'center' },
});
