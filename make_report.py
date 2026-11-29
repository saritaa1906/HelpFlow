from pathlib import Path
from reportlab.lib.colors import HexColor, white
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak

OUT = Path('output/pdf/entrega_helpflow_modelo.pdf')
OUT.parent.mkdir(parents=True, exist_ok=True)
PURPLE, DARK, SURFACE = HexColor('#7C5CFC'), HexColor('#111827'), HexColor('#273449')
TEXT, MUTED, CYAN, LINE = HexColor('#1F2937'), HexColor('#64748B'), HexColor('#22D3EE'), HexColor('#D7DCE5')
styles = getSampleStyleSheet()
styles.add(ParagraphStyle('TitleHF', parent=styles['Title'], fontName='Helvetica-Bold', fontSize=29, leading=34, alignment=TA_CENTER, textColor=PURPLE, spaceAfter=9))
styles.add(ParagraphStyle('SubHF', parent=styles['Normal'], fontSize=12.5, leading=18, alignment=TA_CENTER, textColor=MUTED))
styles.add(ParagraphStyle('H1HF', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=20, leading=25, textColor=DARK, spaceAfter=11))
styles.add(ParagraphStyle('H2HF', parent=styles['Heading2'], fontName='Helvetica-Bold', fontSize=13.5, leading=17, textColor=PURPLE, spaceBefore=10, spaceAfter=6))
styles.add(ParagraphStyle('BodyHF', parent=styles['BodyText'], fontSize=10.3, leading=14.5, textColor=TEXT, spaceAfter=7))
styles.add(ParagraphStyle('SmallHF', parent=styles['BodyText'], fontSize=8.6, leading=11.2, textColor=MUTED))
styles.add(ParagraphStyle('CalloutHF', parent=styles['BodyText'], fontSize=10, leading=14, textColor=TEXT, backColor=HexColor('#F4F1FF'), borderColor=HexColor('#CFC5FF'), borderWidth=.5, borderPadding=10, spaceBefore=7, spaceAfter=12))

def p(text, style='BodyHF'): return Paragraph(text, styles[style])
def box(rows, widths, bg=white):
    table = Table(rows, colWidths=widths)
    table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),bg),('BOX',(0,0),(-1,-1),.5,LINE),('INNERGRID',(0,0),(-1,-1),.5,LINE),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),11),('RIGHTPADDING',(0,0),(-1,-1),11),('TOPPADDING',(0,0),(-1,-1),10),('BOTTOMPADDING',(0,0),(-1,-1),10)]))
    return table
def footer(canvas, doc):
    canvas.saveState(); canvas.setStrokeColor(LINE); canvas.line(2*cm, 1.5*cm, A4[0]-2*cm, 1.5*cm)
    canvas.setFont('Helvetica', 8); canvas.setFillColor(MUTED); canvas.drawString(2*cm, 1.1*cm, 'HelpFlow - Gestão Inteligente de Chamados de TI')
    canvas.drawRightString(A4[0]-2*cm, 1.1*cm, f'Página {doc.page}'); canvas.restoreState()

story = [Spacer(1, 3.0*cm), p('HELPFLOW', 'TitleHF'), p('Gestão Inteligente de Chamados de TI', 'SubHF'), Spacer(1, 1.35*cm)]
cover = [[p('<b>Aluno(a)</b><br/>[PREENCHER NOME COMPLETO]'), p('<b>Turma</b><br/>[PREENCHER TURMA]')], [p('<b>Problema resolvido</b><br/>Organiza solicitações de suporte e o inventário de ativos de TI em um único fluxo.'), p('<b>Público-alvo</b><br/>Equipes de TI, técnicos, colaboradores e gestores de organizações.')]]
story += [box(cover, [8.25*cm, 8.25*cm], HexColor('#F8FAFC')), Spacer(1,.8*cm), p('<b>Modelo de entrega:</b> substitua todos os campos entre colchetes, inclua links públicos válidos e adicione apenas capturas reais do aplicativo testado.', 'CalloutHF'), PageBreak()]

story += [p('1. Aplicativo e proposta', 'H1HF'), p('<b>HelpFlow</b> é um Service Desk para registrar, acompanhar e organizar chamados de TI, equipamentos associados e histórico de ações. A interface foi concebida para uso responsivo e pode funcionar como PWA.'), p('Funcionalidades previstas', 'H2HF')]
features = [[p('<b>Chamados</b><br/>Cadastro, busca, filtros, edição, exclusão confirmada, prioridade, status e SLA demonstrativo.'), p('<b>Equipamentos</b><br/>Inventário de ativos e associação opcional a chamados.'), p('<b>Histórico</b><br/>Registro local de criações, alterações de status, edições e exclusões.')]]
story += [box(features, [5.5*cm]*3, HexColor('#F4F1FF')), p('Links do projeto', 'H2HF'), box([[p('<b>Protótipo Figma</b><br/>https://www.figma.com/proto/xBmyDHxcVykAiKq2O40EDk/HelpFlow?node-id=0-1&amp;t=O4zlp9rdadpUkyDk-1'), p('<b>Aplicativo publicado</b><br/>[COLAR LINK PÚBLICO DO APP]')]], [8.25*cm, 8.25*cm], HexColor('#F8FAFC')), p('Observação técnica', 'H2HF'), p('A integração com Make e Google Sheets deve ser configurada e testada antes de ser apresentada como funcional. Enquanto isso, o protótipo utiliza armazenamento local do navegador.'), PageBreak()]

story += [p('2. Evidências CRUD', 'H1HF'), p('Insira abaixo capturas próprias, produzidas após testar o aplicativo. Mantenha as legendas para identificar claramente cada operação.')]
evidence = [['Figura','Captura a inserir','Legenda'], ['1','[INSERIR PRINT: formulário de novo chamado preenchido]','Figura 1 - CREATE: chamado criado no HelpFlow.'], ['2','[INSERIR PRINT: central de chamados com registro visível]','Figura 2 - READ: chamado listado com seus dados e status.'], ['3','[INSERIR PRINT: edição de chamado ou equipamento]','Figura 3 - UPDATE: registro atualizado com sucesso.'], ['4','[INSERIR PRINT: diálogo de confirmação e resultado]','Figura 4 - DELETE: exclusão confirmada e registro removido.']]
rows = [[p(cell, 'BodyHF' if i == 0 else 'SmallHF') for cell in row] for i, row in enumerate(evidence)]
table = Table(rows, colWidths=[1.35*cm,7.0*cm,8.15*cm], repeatRows=1)
table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),PURPLE),('TEXTCOLOR',(0,0),(-1,0),white),('GRID',(0,0),(-1,-1),.45,LINE),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8),('BACKGROUND',(0,1),(-1,-1),HexColor('#F8FAFC'))]))
story += [table, Spacer(1,.45*cm), p('Sugestão: use uma captura extra para mostrar o cadastro de equipamento e sua associação a um chamado, caso a atividade permita mais evidências.', 'CalloutHF'), PageBreak()]

story += [p('3. Checklist final e conclusão', 'H1HF'), p('Antes de exportar a entrega final', 'H2HF')]
check = ['[ ] Inserir nome completo e turma na capa.', '[x] Inserir link público do Figma.', '[ ] Publicar o aplicativo em HTTPS e inserir o link de acesso.', '[ ] Inserir capturas reais das operações CRUD com as legendas.', '[ ] Testar o link publicado em janela anônima e em tela pequena.', '[ ] Se houver Make/Google Sheets, testar todos os cenários antes de declarar a integração concluída.', '[ ] Exportar o PDF e revisar legibilidade, links e paginação.']
story += [p(item) for item in check]
story += [Spacer(1,.35*cm), p('Conclusão (opcional)', 'H2HF'), p('[ESCREVA AQUI UMA CONCLUSÃO PESSOAL SOBRE O DESENVOLVIMENTO, OS TESTES E OS APRENDIZADOS DO PROJETO.]', 'CalloutHF')]
SimpleDocTemplate(str(OUT), pagesize=A4, rightMargin=2*cm, leftMargin=2*cm, topMargin=2*cm, bottomMargin=2*cm, title='Entrega HelpFlow - Modelo').build(story, onFirstPage=footer, onLaterPages=footer)
print(OUT.resolve())
