package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.model.Bilhete;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Optional;

/**
 * QR do bilhete = "CODIGO.ASSINATURA". A assinatura e um HMAC-SHA256 (chave do servidor) do codigo
 * + token unico do bilhete. Sem a chave nao e possivel gerar um QR valido, e o QR de um bilhete
 * cancelado nao vale para quem comprar a mesma poltrona depois.
 */
@Service
public class QrService {

    private static final String ALGORITMO = "HmacSHA256";
    private static final int TAMANHO_ASSINATURA = 16;
    private static final int TAMANHO_MAXIMO_QR = 200;

    /** Partes de um QR lido: codigo do bilhete e assinatura. */
    public record QrLido(String codigo, String assinatura) {
    }

    private final byte[] segredo;

    public QrService(@Value("${portaozero.qr.segredo}") String segredo) {
        this.segredo = segredo.getBytes(StandardCharsets.UTF_8);
    }

    public String gerar(Bilhete bilhete) {
        return bilhete.getCodigo() + "." + assinar(bilhete);
    }

    /** Separa codigo e assinatura; vazio se o texto nem tem o formato de um QR do PortaoZero. */
    public Optional<QrLido> ler(String qr) {
        if (qr == null || qr.length() > TAMANHO_MAXIMO_QR) {
            return Optional.empty();
        }
        String texto = qr.trim();
        int ponto = texto.lastIndexOf('.');
        if (ponto <= 0 || ponto == texto.length() - 1) {
            return Optional.empty();
        }
        return Optional.of(new QrLido(texto.substring(0, ponto).toUpperCase(), texto.substring(ponto + 1)));
    }

    /** Confere a assinatura em tempo constante. */
    public boolean confere(Bilhete bilhete, String assinatura) {
        return MessageDigest.isEqual(assinar(bilhete).getBytes(StandardCharsets.UTF_8),
                assinatura.getBytes(StandardCharsets.UTF_8));
    }

    private String assinar(Bilhete bilhete) {
        try {
            Mac mac = Mac.getInstance(ALGORITMO);
            mac.init(new SecretKeySpec(segredo, ALGORITMO));
            String conteudo = bilhete.getCodigo().toUpperCase() + ":" + bilhete.getTokenQr();
            byte[] hash = mac.doFinal(conteudo.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash).substring(0, TAMANHO_ASSINATURA);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Nao foi possivel assinar o QR", e);
        }
    }
}
