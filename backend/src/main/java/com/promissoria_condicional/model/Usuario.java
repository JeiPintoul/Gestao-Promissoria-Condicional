package com.promissoria_condicional.model;

import com.promissoria_condicional.model.enums.CargoUsuario;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * Representa um usuário do sistema, com suas credenciais e permissões.
 */
@Entity
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Usuario implements UserDetails {

    /**
     * Chave primária da tabela. Identificador único para cada usuário.
     */
    @Id
    @Setter(AccessLevel.NONE)
    private String id;

    /**
     * Nome do usuário, utilizado para login. Deve ser único.
     */
    @Column(nullable = false, unique = true)
    private String nome;

    /**
     * Senha do usuário. Será armazenada de forma criptografada (hash)
     * pela camada de segurança (Spring Security).
     */
    @Column(nullable = false)
    private String senha;

    /**
     * Papel (cargo) do usuário no sistema, que define suas permissões.
     * Usamos um Enum para garantir que apenas valores válidos sejam utilizados.
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CargoUsuario cargo; // Usando o novo nome do Enum

    /**
     * Controla se a conta do usuário está ativa. Em vez de deletar um usuário,
     * nós o desativamos para manter a integridade do histórico de registros.
     */
    @Column(nullable = false)
    private boolean ativo;

    /**
     * Relacionamento "Um-para-Muitos": Um Usuário pode registrar Muitos Pagamentos.
     * A cascata é definida como PERSIST para que, ao salvar um novo usuário com novos pagamentos,
     * os pagamentos também sejam salvos. Crucialmente, NÃO inclui REMOVE,
     * para que ao desativar/deletar um usuário, seu histórico de pagamentos permaneça intacto.
     */
    @OneToMany(mappedBy = "usuario", cascade = CascadeType.PERSIST, fetch = FetchType.LAZY)
    private List<Pagamento> pagamentosRegistrados;

    /**
     * Data e hora de quando o usuário foi criado.
     */
    @Column(name = "created_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    // MÉTODOS DA INTERFACE UserDetails

    /**
     * Retorna as permissões (cargos) do utilizador. O Spring Security usa isto para autorização.
     * O prefixo "ROLE_" é uma convenção do Spring Security.
     */
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + this.cargo.name()));
    }

    /**
     * Retorna a senha do utilizador. O Spring Security usa isto para verificar a autenticação.
     */
    @Override
    public String getPassword() {
        return this.senha;
    }

    /**
     * Retorna o nome de utilizador. O Spring Security usa isto para identificação.
     */
    @Override
    public String getUsername() {
        return this.nome;
    }

    /**
     * Verifica se a conta do utilizador não expirou.
     * (Para o nosso sistema, uma conta nunca expira, então retornamos true).
     */
    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    /**
     * Verifica se a conta do utilizador não está bloqueada.
     * (Para o nosso sistema, não temos lógica de bloqueio, então retornamos true).
     */
    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    /**
     * Verifica se as credenciais do utilizador (senha) não expiraram.
     * (Para o nosso sistema, as senhas não expiram, então retornamos true).
     */
    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    /**
     * Verifica se o utilizador está ativo. O Spring Security usa isto para desativar logins.
     * Mapeamos diretamente para o nosso campo "ativo".
     */
    @Override
    public boolean isEnabled() {
        return this.ativo;
    }

}
