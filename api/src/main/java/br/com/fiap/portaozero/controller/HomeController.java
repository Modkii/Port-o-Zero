package br.com.fiap.portaozero.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** "/" e "/painel" abrem o painel web do terminal (static/painel/index.html). */
@Controller
public class HomeController {

    @GetMapping("/")
    public String inicio() {
        return "redirect:/painel/";
    }

    @GetMapping("/painel")
    public String painelSemBarra() {
        return "redirect:/painel/";
    }

    @GetMapping("/painel/")
    public String painel() {
        return "forward:/painel/index.html";
    }
}
