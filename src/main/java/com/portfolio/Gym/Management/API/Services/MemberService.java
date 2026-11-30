package com.portfolio.Gym.Management.API.Services;

import com.portfolio.Gym.Management.API.DTO.MemberRequestDTO;
import com.portfolio.Gym.Management.API.DTO.MemberResponseDTO;
import com.portfolio.Gym.Management.API.DTO.MemberUpdateDTO;
import com.portfolio.Gym.Management.API.Entities.Member;
import com.portfolio.Gym.Management.API.Entities.User;
import com.portfolio.Gym.Management.API.Exceptions.BusinessRuleException;
import com.portfolio.Gym.Management.API.Repositories.MemberRepository;
import com.portfolio.Gym.Management.API.Exceptions.ResourceNotFoundException;
import com.portfolio.Gym.Management.API.Repositories.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class MemberService {
    private final MemberRepository memberRepository;
    private final UserRepository userRepository;

    public MemberService(MemberRepository memberRepository, UserRepository userRepository) {
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public MemberResponseDTO createMember(MemberRequestDTO inputData ){
        Member member = new Member(inputData);
        User owner = userRepository.findByEmailIgnoreCase(member.getEmail()).orElse(null);
        if (owner != null) {
            if (memberRepository.existsByUser_Id(owner.getId())) {
                throw new BusinessRuleException("O usuário já possui um cadastro de aluno");
            }
            member.setUser(owner);
        }
        Member memberSalva = memberRepository.save(member);
        return new MemberResponseDTO(memberSalva);
    }

    public List<MemberResponseDTO> listAll(UserDetails requester){
     List<Member> members = isAdmin(requester)
             ? memberRepository.findAll()
             : memberRepository.findAllByUser_EmailIgnoreCase(requester.getUsername());
     return members.stream()
             .map(MemberResponseDTO::new)
             .toList();
    }

    public MemberResponseDTO findById(Long id, UserDetails requester){
        Member member = memberRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Membro não encontrado"));
        if (!isAdmin(requester)
                && !memberRepository.existsByIdAndUser_EmailIgnoreCase(id, requester.getUsername())) {
            throw new AccessDeniedException("Você não tem acesso a este cadastro");
        }
        return new MemberResponseDTO(member);
    }

    public MemberResponseDTO update(Long id, MemberUpdateDTO updateData){
            Member member = memberRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Membro não encontrado"));

            member.setName(updateData.name());
            member.setEmail(updateData.email());
            member.setPhone(updateData.phone());

            Member memberUpdate = memberRepository.save(member);
            return new MemberResponseDTO(memberUpdate);
    }

    public void delete(Long id){
        Member member = memberRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Membro não encontrado"));
        memberRepository.delete(member);
    }

    private boolean isAdmin(UserDetails requester) {
        return requester.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
    }
}


