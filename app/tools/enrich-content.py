#!/usr/bin/env python3
"""Enrich structures-content.json with OpenEvidence-distilled panel text (2026-11-29).

Source: ~/workspace/brain-3d/oe-batch1-notes.md (Q1-Q5) and oe-batch2-notes.md (Q6-Q10),
which are own-words distillations of OpenEvidence answers. Panel text below is distilled
from those notes only; nothing beyond the notes is added. Each enriched entry gets
"oe_url" pointing to the OpenEvidence answer it came from.

Rules:
- Empty entries (all 5 text fields empty): fill all fields from OE notes.
- Definition-only entries covered by OE notes: keep existing definition, fill only
  empty fields, add oe_url.
- All other (lesson-curated full) entries: untouched.
L/R pairs share the same text (keyed by label).
"""
import json, os, shutil, sys

APP = "/home/hatch/workspace/brain-3d/app"
SRC = f"{APP}/public/data/structures-content.json"
BACKUP = "/home/hatch/workspace/brain-3d/structures-content.pre-oe-2026-11-29.json"

U1 = "https://www.openevidence.com/ask/fa1108f8-d88e-4e74-99d3-b893ac047ca0"  # Q1 thalamus
U2 = "https://www.openevidence.com/ask/3913e21f-039c-4c16-8c09-64e453d732f3"  # Q2 hypothalamus
U3 = "https://www.openevidence.com/ask/c1300d90-7de6-420b-a861-e6bbbecd75fe"  # Q3 brainstem nuclei
U4 = "https://www.openevidence.com/ask/146ef927-23c3-4e79-8e3b-666f471ca7d7"  # Q4 deep grey
U5 = "https://www.openevidence.com/ask/42fc71f9-694e-4d9f-8309-9bb4dacf3fd0"  # Q5 small vessels
U6 = "https://www.openevidence.com/ask/2038d571-d7a2-4b28-ad4a-d72c009cda8f"  # Q6 cortical sulci/gyri
U7 = "https://www.openevidence.com/ask/40c0ab39-585f-4ac1-8c84-d2e4e4749740"  # Q7 cerebellar lobules
U8 = "https://www.openevidence.com/ask/4164d211-5c0f-4d75-bd36-d16e9d450dfc"  # Q8 white matter tracts
U9 = "https://www.openevidence.com/ask/d73e264d-bd2f-4a2f-b07b-97fdfcaff836"  # Q9 cranial nerves
U10 = "https://www.openevidence.com/ask/2eae1f13-3794-4dad-a40a-4cfc9d21ef77"  # Q10 planum/Heschl/Jensen

# label -> (oe_url, definition, relations, function, clinical_pearl, surgical_note)
E = {}
def oe(label, url, definition="", relations="", function="", clinical_pearl="", surgical_note=""):
    E[label] = (url, definition, relations, function, clinical_pearl, surgical_note)

# ---------- Q1 Thalamic nuclei ----------
oe("Mediodorsal nucleus", U1,
   "Thalamic nucleus medial to the internal medullary lamina, lining the third ventricle and centered on the massa intermedia.",
   "Reciprocal connections with prefrontal and orbitofrontal cortex; also linked to striatum and amygdala.",
   "Executive function, decision-making and affect.",
   "Paramedian (thalamoperforating) infarcts can cause abulia and thalamic dementia.",
   "Exposed in transcallosal third-ventricle approaches; investigational epilepsy DBS target.")
oe("Intralaminar and lateral posterior nuclei", U1,
   "Combined label: intralaminar nuclei lie within the internal medullary lamina (CM-Pf posterior); the lateral posterior nucleus sits behind the lateral dorsal nucleus, in front of the pulvinar.",
   "Intralaminar: diffuse cortical and striatal projections with brainstem reticular input. Lateral posterior: superior colliculus/pretectum in, parietal association cortex out.",
   "Intralaminar: arousal, consciousness, attention. Lateral posterior: visuospatial integration and attention.",
   "Bilateral paramedian lesions can cause coma or hypersomnolence; posterior lateral-posterior lesions give neglect and visuospatial deficits.",
   "CM is an investigational DBS target (generalized epilepsy, Tourette); central thalamic DBS studied in the minimally conscious state.")
oe("Medial geniculate body", U1,
   "Posteroinferior thalamic body under the pulvinar, medial to the lateral geniculate body, on the ambient (cisternal) surface.",
   "Inferior colliculus via its brachium in; auditory radiation to Heschl's gyrus out.",
   "Auditory relay to primary auditory cortex.",
   "Lesions often cause little deficit because auditory input is bilateral.",
   "Ambient/crural cistern exposure (subtemporal, transchoroidal approaches).")
oe("Stria medullaris thalami", U1,
   "White-matter band along the dorsomedial thalamic border at the taenia thalami (attachment of the third-ventricle tela choroidea).",
   "Carries septum, lateral hypothalamus, preoptic area and pallidum fibers to the habenula.",
   "Main afferent pathway to the habenula.", "",
   "Landmark in transchoroidal and interforniceal approaches; marks the thalamic edge of the velum interpositum.")
oe("Habenula", U1,
   "Dorsomedial posterior thalamic (epithalamic) nucleus at the base of the pineal stalk, in front of the posterior commissure; the habenular commissure joins the two sides.",
   "Stria medullaris in; fasciculus retroflexus out to the interpeduncular nucleus, VTA and raphe.",
   "Reward, aversion and mood.", "",
   "Relevant in pineal-region surgery; investigational DBS target for depression and addiction.")
oe("Posterior commissure", U1,
   "Commissure in the posterior wall of the third ventricle, above the aqueduct inlet, below the habenular commissure and pineal.",
   "Connects the pretectal nuclei; fibers run toward the medial longitudinal fasciculus.",
   "Consensual light reflex and vertical gaze.",
   "Parinaud syndrome from pineal-region tumors or hydrocephalus.",
   "The AC-PC line is the stereotactic reference; landmark for the aqueduct on endoscopy.")
oe("Ventral laterodorsal nucleus", U1,
   "Lateral dorsal thalamic nucleus (LD): most dorsal part of the lateral group, behind the anterior nuclei, with its own thin fiber capsule. ('Ventral laterodorsal' is non-standard nomenclature.)",
   "Cingulate, retrosplenial and parietal cortex; limbic connections like the anterior nuclei.",
   "Spatial memory and attention.", "",
   "Lies under the ventricular (dorsal) surface, so it is at risk in transventricular approaches.")
oe("Ventral lateroventral nucleus", U1,
   "Ventral lateral thalamic nucleus (VL: Voa/Vop/Vim): ventrolateral thalamus medial to the posterior limb of the internal capsule, in front of VPL/VPM. ('Ventral lateroventral' is non-standard nomenclature.)",
   "Anterior part from GPi; posterior part (Vim) from the dentate nucleus via the dentatorubrothalamic tract, then to motor cortex.",
   "Motor coordination.",
   "Too lateral a lesion or stimulation hits the capsule (weakness, dysarthria); too posterior hits Vc/VPL (paresthesia, dysgeusia).",
   "Vim DBS, radiofrequency thalamotomy or MRgFUS for essential and Parkinson tremor; bilateral procedures raise speech and gait risk.")
oe("Anterior nuclei of thalamus", U1, "",
   "Rostral thalamus inside the split of the internal medullary lamina; anterior tubercle on the lateral-ventricle floor behind the foramen of Monro. Mammillothalamic tract in; cingulate and parahippocampal cortex out (Papez circuit).",
   "Episodic memory and spatial navigation.",
   "Lesions involving the mammillothalamic tract cause amnesia.",
   "Anterior nucleus (ANT) DBS is the FDA-approved thalamic DBS target for focal epilepsy (SANTE trial).")

# ---------- Q2 Hypothalamus ----------
oe("Preoptic hypothalamus", U2,
   "Rostral hypothalamic region at the lamina terminalis (OVLT), above the chiasm; medial/lateral/median preoptic nuclei.",
   "Supplied by AComA hypothalamic twigs, the subcallosal artery and A1 perforators.",
   "Thermoregulation (heat loss), sleep (VLPO), GnRH, osmoreception/thirst and reproductive behavior.",
   "Injury to the anterior osmoreceptors carries a higher risk of adipsic diabetes insipidus; also hyperthermia/poikilothermia and sleep-circadian disruption.",
   "At risk in translamina terminalis exposure; preserve AComA/subcallosal perforators (subcallosal injury can cause memory deficit via the fornix).")
oe("Anterior hypothalamus", U2,
   "Supraoptic (anterior) hypothalamic region above the chiasm: supraoptic, paraventricular, suprachiasmatic and anterior hypothalamic nuclei.",
   "AComA/A1 perforators and superior hypophyseal twigs.",
   "AVP/oxytocin (magnocellular SON/PVN), CRH/TRH (parvocellular PVN), circadian rhythm and sympathetic tone.",
   "DI without direct stalk injury points to SON/PVN damage.",
   "Preserve the superior hypophyseal arteries and AComA twigs in sellar/suprasellar surgery.")
oe("Tuberal hypothalamus", U2,
   "Tuberal region behind the chiasm, above the tuber cinereum/median eminence: arcuate, ventromedial, dorsomedial, lateral hypothalamic area and tuberomammillary nuclei.",
   "PComA anterior (premammillary) perforators; internal capsule laterally.",
   "Appetite and satiety (POMC/AgRP, leptin), GHRH, dopamine (prolactin inhibition) and releasing hormones to the median eminence.",
   "VMH/arcuate injury causes hypothalamic obesity with hyperphagia and panhypopituitarism (hyperprolactinemia from lost dopamine inhibition).",
   "Preserve the PComA premammillary branches; hypothalamic infarction often follows perforator sacrifice rather than direct manipulation.")
oe("Posterior hypothalamus", U2,
   "Mammillary (posterior) region from the mammillary bodies to the posterior perforated substance, continuous with the midbrain tegmentum.",
   "PComA posterior perforators and P1 thalamoperforators.",
   "Memory (Papez circuit), arousal, heat conservation and autonomic output.",
   "Injury causes memory impairment, somnolence/hypoarousal and hypothermia.",
   "Acute severe diencephalic dysfunction: decreased consciousness, thermal instability, sodium derangements, autonomic and respiratory abnormalities.")
oe("Neurohypophysis", U2,
   "Posterior pituitary system: median eminence, infundibular stem and pars nervosa; axon terminals from SON/PVN with pituicytes.",
   "Superior hypophyseal artery supplies median eminence/stalk, inferior hypophyseal artery the pars nervosa; the median eminence lies outside the blood-brain barrier.",
   "Stores and releases AVP and oxytocin into systemic blood; the median eminence is where releasing hormones enter the portal capillaries to the adenohypophysis.",
   "Stalk transection can produce a triphasic response: DI, then an SIADH-like release phase around days 5-10, then permanent DI.",
   "Postoperative AVP deficiency is 5-30% transient and 1-4% permanent after sellar adenoma surgery, versus 10-25% after craniopharyngioma surgery.")
oe("Lateral hypothalamus", U2, "",
   "Lateral hypothalamic area, listed among the tuberal-region nuclei; also a source of stria medullaris fibers to the habenula.", "", "",
   "Tuberal territory is supplied by PComA premammillary perforators; preserve them in suprasellar surgery.")

# ---------- Q3 Brainstem nuclei ----------
oe("Nucleus of oculomotor nerve", U3,
   "Midbrain nucleus at the superior colliculus level, ventral to the periaqueductal gray, with paired and unpaired subnuclei.",
   "Fascicles cross the red nucleus; the perioculomotor zone is bordered by PCA above and SCA below.",
   "Innervates all extraocular muscles except superior oblique (IV) and lateral rectus (VI), plus levator palpebrae.",
   "Nuclear lesion: ipsilateral III palsy plus bilateral ptosis (single central caudal subnucleus) and contralateral superior rectus weakness. Fascicular lesions cause Weber (with peduncle) or Benedikt/Claude (with red nucleus) syndromes.",
   "Perioculomotor (anterior mesencephalic) entry zone: lateral to the III fascicles, medial to the corticospinal tract.")
oe("Accessory nucleus of oculomotor nerve", U3,
   "Edinger-Westphal (accessory oculomotor) nucleus: smaller cholinergic neurons just dorsal to the oculomotor complex.",
   "Preganglionic parasympathetic outflow via the ciliary ganglion.",
   "Pupillary constriction and accommodation.",
   "Fixed, dilated pupil with absent light and near responses; light-near dissociation in Parinaud syndrome. Pupil-sparing argues against compression.",
   "Pupil checks in herniation: III compression produces mydriasis.")
oe("Superior colliculus", U3,
   "Dorsal midbrain tectum at the rostral level.",
   "The adjacent pretectum and posterior commissure control upgaze.",
   "Visual reflexes, orienting and saccade targeting.",
   "Parinaud (dorsal midbrain) syndrome: upgaze palsy overcome by the doll's-head maneuver, convergence-retraction nystagmus, Collier sign, light-near dissociation, setting-sun eyes.",
   "The supracollicular entry zone has the largest safe area for reaching the tectum; the infracollicular zone is also used.")
oe("Red nucleus", U3,
   "Paramedian midbrain tegmentum at the superior colliculus level, crossed by the III fascicles.",
   "Rubrospinal and cerebellar relay in the dentatorubrothalamic pathway.",
   "Motor coordination.",
   "Contralateral ataxia and Holmes (rubral) tremor; Claude syndrome (III + ataxia), Benedikt syndrome (+ choreoathetosis).",
   "Avoid on deep anteromedial midbrain approaches.")
oe("Motor nucleus of facial nerve", U3,
   "Caudal ventrolateral pontine tegmentum; its fibers loop around the abducens nucleus (internal genu) to form the facial colliculus.",
   "The facial colliculus overlies the VI nucleus and VII genu on the floor of the fourth ventricle.",
   "Muscles of facial expression and stapedius.",
   "Ipsilateral LMN facial palsy including the forehead, often with VI palsy or gaze palsy (Millard-Gubler, Foville syndromes); hyperacusis.",
   "The facial colliculus is a no-go area: use the suprafacial (largest safe area) or infrafacial triangles; intraoperative mapping of the colliculus is standard.")
oe("Superior salivatory nucleus", U3,
   "Pontine nucleus dorsal-lateral to the facial motor nucleus.",
   "Preganglionic parasympathetic via the nervus intermedius to the pterygopalatine ganglion.",
   "Lacrimal gland and submandibular/sublingual gland secretion.",
   "Reduced tearing and salivation (dry eye with exposure risk).",
   "The nervus intermedius is at risk in cerebellopontine angle surgery.")
oe("Vestibular nuclei", U3,
   "Dorsolateral rostral medulla and caudal pons, beneath the area vestibularis (lateral floor of the fourth ventricle).",
   "Vestibulospinal tracts for posture; gaze via the medial longitudinal fasciculus.",
   "Vestibulo-ocular reflex, posture and gaze stabilization.",
   "Vertigo with nystagmus beating away from the lesion; central signs (gaze-evoked nystagmus, skew deviation) distinguish it from peripheral vestibulopathy. Lateral medullary (Wallenberg) syndrome.",
   "The area acustica can serve as an entry zone to inferior peduncle lesions, protecting the vestibular nuclei medially.")
oe("Pyramid of medulla oblongata", U3,
   "Ventral medulla on either side of the anterior median fissure; decussates caudally.",
   "Contains the corticospinal tract.",
   "Voluntary movement (corticospinal output).",
   "Medial medullary (Dejerine) syndrome: contralateral hemiparesis sparing the face, ipsilateral XII palsy (tongue toward the lesion), contralateral proprioception loss.",
   "The transolivary (anterolateral medulla) entry zone, lateral to the pyramid, has the largest safe working area.")

# ---------- Q4 Deep grey ----------
oe("Substantia nigra", U4,
   "Ventral midbrain lateral and inferior to the red nucleus; SNc is dorsal (dopaminergic), SNr is ventral (GABAergic).",
   "SNc projects to striatum (nigrostriatal); SNr receives striatum/STN and outputs to VA/VL/CM thalamus, superior colliculus and PPN.",
   "SNc: dopaminergic control of movement and reward. SNr: basal ganglia output with tonic inhibition of unwanted movements and saccades.",
   "SNc degeneration underlies the Parkinson disease circuit abnormalities that STN/GPi DBS treats.",
   "SN lies just below the STN, so overshooting a trajectory can affect mood; SNr DBS for freezing of gait is investigational.")
oe("Septal nuclei", U4,
   "Septum verum: midline basal forebrain beneath the septum pellucidum, in front of the anterior commissure, next to the foramen of Monro (medial septum/diagonal band and lateral septum).",
   "Medial septum connects with hippocampus via the precommissural fornix; links to hypothalamus, habenula (stria medullaris), cingulum and forceps minor.",
   "Pacemaker for the hippocampal theta rhythm; memory, reward, emotion and anxiety.",
   "ACoA subcallosal branch infarction (clipping/coiling or vasospasm) causes acute amnesia.",
   "Proposed DBS target for drug-resistant TLE, Alzheimer disease and post-TBI cognitive deficits (evidence mostly animal); septal tumors cause hydrocephalus, memory loss and seizures.")
oe("Basolateral complex", U4,
   "Amygdala basolateral complex (lateral, basal, accessory basal nuclei), deep in the dorsomedial temporal lobe at the roof of the anterior temporal horn, in front of the hippocampal head; phylogenetically newer.",
   "Sensory cortex and thalamus to the lateral nucleus; PFC via uncinate fasciculus; hippocampus. Basal nucleus outputs to central nucleus, PFC, striatum and insula.",
   "Fear conditioning, assigning emotional value to sensory input, emotional memory and social cognition.",
   "Epileptogenic hub in temporal lobe epilepsy; basolateral epileptogenicity is linked to sensory auras.",
   "Included in anterior temporal lobectomy / selective amygdalohippocampectomy; investigational DBS target for anxiety and depression.")
oe("Corticomedial group", U4,
   "Amygdala corticomedial group (cortical, medial, central nuclei), superficial dorsomedial amygdala (semilunar gyrus); continuous with the BNST as the extended amygdala; phylogenetically older.",
   "Olfactory input; the central nucleus is the main output to hypothalamus (PVN), brainstem and BNST via the stria terminalis and ventral amygdalofugal pathway.",
   "Olfactory and social behavior; autonomic, endocrine (HPA axis) and behavioral fear responses.",
   "Mediates autonomic and emotional ictal signs (epigastric rising, fear, tachycardia).",
   "Its medial/superior position borders the optic tract, globus pallidus, anterior choroidal artery and basal forebrain - the main risk during amygdala resection.")
oe("Central nucleus", U4, "",
   "Central nucleus of the amygdala corticomedial group; the main amygdala output to hypothalamus (PVN), brainstem and BNST via the stria terminalis and ventral amygdalofugal pathway.",
   "Autonomic, endocrine (HPA axis) and behavioral fear responses.",
   "Mediates autonomic ictal signs (epigastric rising, tachycardia).",
   "Medial/superior amygdala borders the optic tract and anterior choroidal artery - resection risk.")
oe("Lateral nucleus", U4, "",
   "Lateral nucleus of the amygdala basolateral complex; receives sensory cortex and thalamic input.",
   "Fear conditioning and assigning emotional value to sensory input.",
   "Basolateral epileptogenicity is linked to sensory auras in temporal lobe epilepsy.",
   "Part of the amygdala included in anterior temporal lobectomy / selective amygdalohippocampectomy.")

# ---------- Q5 Small vessels ----------
oe("Anterior spinal artery", U5,
   "A paired ramus from each V4 segment joins near the foramen magnum and runs down the anterior median fissure, reinforced by radiculomedullary feeders (artery of Adamkiewicz usually left, T9-11).",
   "Sulcocommissural branches supply the cord; paramedian perforators supply the medial medulla.",
   "Supplies the anterior two-thirds of the cord and the medial medulla.",
   "Occlusion or iatrogenic injury causes medial medullary infarction or anterior cord syndrome; the T4-9 watershed is most vulnerable.",
   "At risk in skull base/C1-2 surgery, vertebral artery endovascular work, aortic stent grafting and segmental vessel sacrifice.")
oe("Proximal lateral striate branches", U5,
   "Proximal lateral lenticulostriate arteries arising mainly from M1 (65.5%), sometimes M2, fanning through the lateral anterior perforated substance.",
   "Supply putamen, globus pallidus, caudate, internal capsule and corona radiata.",
   "Perforating supply to the deep nuclei and internal capsule.",
   "End arteries with no collateral flow; the classic site of hypertensive hemorrhage and lacunar/branch atheromatous infarction.",
   "Must be preserved when clipping M1/MCA bifurcation aneurysms and in insular/sylvian surgery; injury causes capsular hemiplegia and/or aphasia.")
oe("Orbitofrontal branches of anterior cerebral artery", U5,
   "Orbitofrontal (medial) branch of the ACA: first cortical branch of A2, running forward along the gyrus rectus/orbital surface.",
   "Supplies gyrus rectus, olfactory bulb/tract and medial orbital gyri.",
   "Cortical supply to the medial orbitofrontal region.",
   "Loss is generally tolerated but may cause anosmia and orbitofrontal behavioral change.",
   "At risk in ACoA aneurysm surgery, gyrus rectus resection and subfrontal/olfactory groove approaches.")
oe("Frontal branches of callosomarginal artery", U5,
   "Anterior, middle and posterior internal frontal branches of the callosomarginal artery (from A3 via the pericallosal, running in/near the cingulate sulcus), crossing the medial superior frontal gyrus onto the convexity.",
   "Supply medial/superior superior frontal gyrus including SMA (middle/posterior branches) and cingulate gyrus; the paracentral branch supplies the leg area.",
   "Cortical supply to the medial frontal and SMA region.",
   "Injury causes SMA syndrome/mutism, transcortical motor aphasia and contralateral leg weakness.",
   "Encountered in interhemispheric approaches and parasagittal meningioma surgery; a common donor/recipient in ACA-ACA bypass.")
oe("Callosomarginal artery", U5, "",
   "Arises from A3 via the pericallosal artery and runs in or near the cingulate sulcus, parallel to the pericallosal; its frontal branches cross the medial superior frontal gyrus.",
   "Supplies medial/superior superior frontal gyrus including SMA and the cingulate gyrus; the paracentral branch supplies the leg area.",
   "Injury causes SMA syndrome/mutism and contralateral leg weakness.",
   "At risk in interhemispheric approaches and parasagittal meningioma surgery; common ACA-ACA bypass donor/recipient.")
oe("Anterior intercavernous sinus", U5,
   "Venous channel between the dural layers of the sella under the tuberculum sellae, linking the two cavernous sinuses.",
   "Venous connection between the cavernous sinuses; no parenchymal drainage.",
   "Intercavernous venous link.",
   "Main source of brisk venous bleeding when opening the dura in transsphenoidal surgery, especially if large or plexiform.",
   "Plan with preoperative CE-MRV; control with bipolar coagulation, hemostatic agents, or an incision placed between sinuses.")
oe("Posterior intercavernous sinus", U5,
   "Venous channel between the dural layers along the dorsum sellae, linking the two cavernous sinuses.",
   "Venous connection between the cavernous sinuses; no parenchymal drainage.",
   "Intercavernous venous link.",
   "Brisk venous bleeding risk when opening the dura in transsphenoidal surgery.",
   "Plan with preoperative CE-MRV; an inferior intercavernous sinus can give a corridor into the cavernous sinus.")
oe("Basilar venous plexus", U5,
   "Plexiform venous channels (about 1.1 mm) between the dural layers on the dorsal clivus, thinning below the jugular tubercles; joins the cavernous sinus/ICS above and the inferior petrosal (main outflow) and marginal sinuses below.",
   "Part of the valveless vertebral venous plexus system; sometimes joins hypoglossal canal veins.",
   "Venous reservoir for the clivus and skull base.",
   "A route for tumor, infection and emboli spread and for dural AV fistula drainage; very variable on imaging.",
   "Heavy bleeding and air embolism risk during endoscopic transclival and petroclival approaches; usually controlled with fibrin sealant or flowable hemostatics.")

# ---------- Q6 Cortical sulci/gyri ----------
_CING_DEF = ("Cingulate gyrus runs between the callosal sulcus below and the cingulate sulcus above, "
             "from the subcallosal area to the isthmus behind the splenium, continuing into the parahippocampal gyrus.")
_CING_REL = "The cingulum runs beneath it; the pericallosal artery lies in the callosal sulcus and the callosomarginal artery in the cingulate sulcus."
_CING_PEARL = "Unilateral cingulate resection is usually well tolerated, but bilateral injury risks akinetic mutism or apathy."
oe("Cingulate gyrus (Posteroventral part)", U6,
   _CING_DEF + " The posteroventral part belongs to the posterior cingulate, running from about the medial end of the central sulcus back around the splenium.",
   _CING_REL + " Posterior cingulate is bounded above by the marginal ramus and behind by the splenial sulcus (separating it from precuneus).",
   "Posterior cingulate/retrosplenial cortex: memory and spatial navigation.",
   _CING_PEARL, "Interhemispheric corridor landmark; limbic mesocortex.")
oe("Cingulate gyrus and sulcus (Posterior dorsal part)", U6,
   _CING_DEF + " The posterior dorsal part belongs to the posterior cingulate, running from about the medial end of the central sulcus back around the splenium.",
   _CING_REL + " Posterior cingulate is bounded above by the marginal ramus and behind by the splenial sulcus (separating it from precuneus).",
   "Posterior cingulate/retrosplenial cortex: memory and spatial navigation.",
   _CING_PEARL, "Interhemispheric corridor landmark; limbic mesocortex.")
oe("Cingulate gyrus and sulcus (Middle anterior part)", U6, "",
   _CING_REL,
   "Anterior/mid-cingulate: emotion and motivation, autonomic function (anterior), and cingulate motor areas/action selection (mid-cingulate above the callosal body).",
   _CING_PEARL, "Interhemispheric corridor landmark; limbic mesocortex.")
oe("Cingulate gyrus and sulcus (Middle posterior part)", U6, "",
   _CING_REL,
   "Mid-to-posterior cingulate: action selection transitioning to posterior cingulate memory and spatial navigation functions.",
   _CING_PEARL, "Interhemispheric corridor landmark; limbic mesocortex.")
oe("Cingulate sulcus (Marginal part)", U6,
   "Marginal ramus of the cingulate sulcus: the cingulate sulcus turns upward toward the vertex behind the paracentral lobule.",
   "Separates the paracentral lobule in front from the precuneus behind.",
   "Sulcal landmark for the medial central lobe.",
   "The pars marginalis sign is the most reliable way to find the medial central sulcus on sagittal MRI (the ramus sits just behind its medial end); on axial images it forms a bracket just behind the central sulcus.",
   "Medial central-sulcus localization for interhemispheric surgery.")
oe("Paracentral gyrus and sulcus", U6,
   "Paracentral lobule: the medial continuation of the pre- and postcentral gyri, bounded by the paracentral sulcus in front, the marginal ramus behind and the cingulate sulcus below.",
   "The paracentral sulcus separates the lobule from the medial superior frontal gyrus (SMA in front of it); supply from paracentral/posterior internal frontal arteries, drainage to the superior sagittal sinus.",
   "Motor and sensory cortex for the contralateral leg and foot, plus bladder and perineum (cortical micturition control).",
   "SMA proper starts about 17 mm in front of the central sulcus; SMA injury causes a transient SMA syndrome (weakness/mutism, usually recovering).",
   "At risk in parasagittal meningiomas and interhemispheric approaches; map with stimulation and preserve the bridging veins.")
oe("Paracentral sulcus", U6,
   "Sulcus rising from the cingulate sulcus, forming the front boundary of the paracentral lobule.",
   "Separates the paracentral lobule from the medial superior frontal gyrus, where the SMA lies in front of it.",
   "Landmark for the SMA and leg motor area.",
   "SMA proper starts about 17 mm in front of the central sulcus.",
   "Interhemispheric localization landmark for the medial central lobe.")
oe("Subparietal sulcus", U6,
   "Continuation of the cingulate sulcus backward below the precuneus, between the marginal ramus/cingulate sulcus in front and the parieto-occipital sulcus behind; separates precuneus from cingulate gyrus.",
   "H-shaped in about 50% of hemispheres.",
   "Sulcal landmark on the medial parietal surface.", "",
   "Landmark for the posterior interhemispheric parieto-occipital approach to the trigone and to lesions deep to the cingulate gyrus.")
oe("Lingual gyrus", U6,
   "Inferomedial occipital gyrus between the calcarine sulcus above and the collateral sulcus below; in front it joins the parahippocampal gyrus at the isthmus/splenium.",
   "Forms the lower bank of the calcarine sulcus.",
   "Striate cortex for the contralateral superior quadrant, plus ventral visual processing (color, scene and word recognition).",
   "Lesions cause superior quadrantanopia, achromatopsia and topographic disorientation.",
   "At risk in occipital interhemispheric and supracerebellar transtentorial approaches; the parieto-occipital fissure corridor to the atrium avoids the cuneus and lingual cortex.")
oe("Lunate sulcus", U6,
   "Crescent-shaped sulcus at the occipital pole, curving toward the apex; often segmented and identified in about 64-66% of hemispheres.",
   "Homologue of the primate Affenspalte marking the edge of V1; human striate cortex reaches only slightly onto the lateral surface beyond it.",
   "Borders the V1/V2 visual areas.",
   "Occipital pole resections risk central/macular field loss.",
   "Occipital pole surgical landmark; sulcal patterns vary, so confirm on MRI.")
oe("Transverse occipital sulcus", U6,
   "Vertical sulcus at the end of the intraparietal/intraoccipital sulcus, behind the parieto-occipital fissure, splitting the superior occipital gyrus; present in about 88% of hemispheres.",
   "Neighbors dorsal-stream visual areas (V3A/V7, scene processing).",
   "Dorsal-stream visual neighborhood.", "",
   "Marks the parietal-occipital junction on the convexity and can serve as a parieto-occipital trans-sulcal entry point.")
oe("Anterior occipital sulcus", U6,
   "Vertical sulcus in front of the transverse occipital sulcus, often connecting to the inferior temporal sulcus near the preoccipital notch; marks the lateral temporo-occipital boundary.",
   "Lies near the MT/V5 motion area.",
   "Visual motion neighborhood.",
   "Nomenclature conflicts with the transverse occipital sulcus exist; confirm landmarks on MRI.",
   "On the dominant side, the nearby angular gyrus and posterior temporal language/reading cortex require mapping.")
oe("Occipitotemporal sulcus (Lateral part)", U6,
   "Basal sulcus between the inferior temporal gyrus laterally and the fusiform gyrus medially (the collateral sulcus lies further medial).",
   "Fusiform gyrus forms its medial bank.",
   "Ventral visual stream: fusiform face area and, on the left, the visual word form area.",
   "Injury causes prosopagnosia or alexia.",
   "A basal corridor (subtemporal approach) and landmark for temporo-occipital resections.")
oe("Orbital gyri (Frontomarginal gyrus and sulcus)", U6,
   "Orbital gyri of the orbitofrontal surface (medial, anterior, posterior and lateral), defined by the medial, lateral and transverse orbital sulci in an H/X/K pattern.",
   "The olfactory sulcus borders the gyrus rectus medially; the posterior orbital gyrus faces the anterior perforated substance; the lateral orbital gyrus continues into pars orbitalis.",
   "Reward valuation, decision-making and social behavior.",
   "Bilateral injury causes disinhibition and personality change; a common contusion site (orbital roof imprint).",
   "The olfactory tract in the olfactory sulcus is at risk in subfrontal approaches; gyrus rectus resection gives access in ACoA aneurysm surgery.")
oe("Orbital sulci (H-shaped orbital sulci)", U6,
   "Medial, lateral and transverse orbital sulci forming an H, X or K pattern on the orbitofrontal surface.",
   "Define the medial, anterior, posterior and lateral orbital gyri; the olfactory sulcus borders the gyrus rectus.",
   "Sulcal pattern landmark for orbitofrontal cortex (reward/decision).",
   "Sulcal patterns vary between people and hemispheres; confirm on MRI.",
   "Subfrontal approach landmark; the olfactory tract lies in the olfactory sulcus.")
oe("Orbital sulci (Lateral Orbital sulcus)", U6,
   "Lateral limb of the H-shaped orbital sulci on the orbitofrontal surface.",
   "With the medial and transverse orbital sulci, defines the four orbital gyri.",
   "Landmark for the lateral orbital gyrus (which continues into pars orbitalis).", "",
   "Subfrontal/orbitofrontal surgical landmark.")
oe("Transverse frontopolar gyrus and sulcus", U6,
   "Short horizontal gyri at the frontal pole where the superior and middle frontal gyri end, between the frontomarginal sulcus and the orbital surface (BA10).",
   "Sits next to the frontal sinus and fronto-basal bone.",
   "Frontopolar higher-order cognition, multitasking and prospective memory; non-eloquent.", "",
   "Anterior limit of frontal lobectomy/frontopolar resection; relevant to bifrontal and anterior interhemispheric approaches.")

# ---------- Q7 Cerebellar lobules ----------
oe("Anterior quadrangular lobule", U7,
   "Hemispheric lobules IV-V, counterpart of the culmen; bounded caudally by the primary fissure (anterior/posterior lobe border).",
   "Tentorial (superior) surface with culmen, declive and folium.",
   "Anterior lobe sensorimotor function: trunk and limb coordination and gait.",
   "Classic alcoholic degeneration affects the anterior lobe/superior vermis.",
   "Tentorial surface is the exposure for supracerebellar infratentorial approaches.")
oe("Posterior quadrangular lobule", U7,
   "Posterior quadrangular (simplex) lobule VI, counterpart of the declive; bounded caudally by the postclival (superior posterior) fissure.",
   "Tentorial (superior) surface.",
   "Posterior hemisphere: cognition, language (right-lateralized), spatial processing (left) and working memory.",
   "Posterior hemisphere lesions give the cerebellar cognitive-affective syndrome.",
   "Tentorial surface; supracerebellar infratentorial exposure.")
oe("Biventral lobule", U7,
   "Biventral (paramedian) lobule VIII, counterpart of the pyramis; bounded caudally by the secondary (postpyramidal) fissure.",
   "Suboccipital surface, flanked by semilunar and tonsillar lobules.",
   "Posterior lobe function; limb deficits are ipsilateral to the lesion.", "",
   "Suboccipital surface exposed by suboccipital craniotomy.")
oe("Gracile lobule", U7,
   "Gracile (paramedian/VIIB) lobule between the inferior semilunar and biventral lobules; some nomenclatures merge it with one of its neighbors.",
   "Counterpart region of the tuber (VIIA-B) together with the inferior semilunar lobule (Crus II).",
   "Posterior hemisphere cognition, language and spatial processing.",
   "Posterior hemisphere lesions give the cerebellar cognitive-affective syndrome.",
   "Suboccipital surface landmark.")
oe("Inferior semilunar lobule", U7,
   "Inferior semilunar lobule (Crus II, VIIA-B), counterpart of the tuber; bounded caudally by the prepyramidal/ansoparamedian fissure.",
   "Suboccipital surface.",
   "Posterior hemisphere cognition, language, spatial processing and working memory.",
   "Posterior hemisphere lesions give the cerebellar cognitive-affective syndrome.",
   "Suboccipital craniotomy exposure.")
oe("Superior semilunar lobule", U7,
   "Superior semilunar lobule (Crus I, VIIA), counterpart of the folium; bounded caudally by the horizontal/petrosal fissure.",
   "Tentorial (superior) surface.",
   "Posterior hemisphere cognition, language, spatial processing and working memory.",
   "Posterior hemisphere lesions give the cerebellar cognitive-affective syndrome.",
   "Tentorial surface; supracerebellar infratentorial exposure.")
oe("Lingula of cerebellum", U7,
   "Vermian lobule I (lingula; hemispheric wing = vinculum); bounded caudally by the precentral fissure.",
   "Petrosal (anterior) surface above the fourth ventricle, with the central lobule and culmen.",
   "Anterior lobe sensorimotor function (trunk/limb coordination).", "",
   "Petrosal surface is retracted in the retrosigmoid approach.")
oe("Declive", U7,
   "Vermian lobule VI (declive), counterpart of the posterior quadrangular (simplex) lobule; bounded caudally by the postclival fissure.",
   "Tentorial (superior) surface with culmen and folium.",
   "Superior vermis: trunk and limb coordination and gait; the paravermal zone controls speech articulation.", "",
   "Tentorial surface in supracerebellar approaches; vermis split risks truncal ataxia and cerebellar mutism.")
oe("Folium of vermis", U7,
   "Vermian lobule VIIA (folium), counterpart of the superior semilunar lobule (Crus I); bounded caudally by the horizontal/petrosal fissure.",
   "Tentorial and suboccipital surfaces (posterior incisura).",
   "Posterior vermis posture and locomotion (with the fastigial nucleus).", "",
   "Suboccipital/tentorial landmark; the telovelar route reaches the fourth ventricle without splitting the vermis.")
oe("Tuber of vermis", U7,
   "Vermian lobule VIIA-B (tuber), counterpart of the inferior semilunar lobule (Crus II) and gracile lobule; bounded caudally by the prepyramidal fissure.",
   "Suboccipital surface (posterior incisura).",
   "Posterior vermis posture and locomotion.", "",
   "Suboccipital exposure; inferior vermis split risks truncal ataxia and cerebellar mutism (dentate outflow injury).")
oe("Pyramis of vermis", U7,
   "Vermian lobule VIII (pyramis), counterpart of the biventral lobule; bounded caudally by the secondary (postpyramidal) fissure.",
   "Suboccipital surface.",
   "Posterior vermis posture and locomotion.", "",
   "Suboccipital landmark; inferior vermis split risks truncal ataxia and cerebellar mutism.")
oe("Uvula of vermis", U7,
   "Vermian lobule IX (uvula), counterpart of the tonsil; bounded caudally by the posterolateral fissure.",
   "Petrosal (anterior) surface below the fourth ventricle, with the nodule.",
   "Vestibular and gravity orientation and oculomotor control (with nodule and flocculus).",
   "Inferior cerebellar strokes can mimic peripheral vertigo.",
   "Near the cerebellomedullary fissure; the telovelar route reaches the fourth ventricle without splitting the vermis.")
oe("Nodule of vermis", U7,
   "Vermian lobule X (nodule), counterpart of the flocculus; together they form the flocculonodular lobe.",
   "Petrosal (anterior) surface below the fourth ventricle.",
   "Vestibular and gravity orientation; VOR, smooth pursuit and nystagmus control.",
   "Nodulus/uvula lesions disturb balance and eye movements.",
   "Petrosal surface landmark in posterior fossa surgery.")
oe("Central lobule", U7, "",
   "Vermian lobules II-III (wing of central lobule laterally); bounded caudally by the preculminate fissure; petrosal surface above the fourth ventricle.",
   "Anterior lobe sensorimotor coordination.", "",
   "Petrosal surface; retracted region in the retrosigmoid approach.")
oe("Culmen", U7, "",
   "Vermian lobules IV-V, counterpart of the anterior quadrangular lobule; bounded caudally by the primary fissure (anterior/posterior lobe border); tentorial and petrosal surfaces.",
   "Anterior lobe/superior vermis trunk and limb coordination and gait.",
   "Classic alcoholic degeneration affects the anterior lobe/superior vermis.",
   "Tentorial surface in supracerebellar infratentorial approaches.")
oe("Tonsil of cerebellum", U7, "",
   "Lobule IX, counterpart of the uvula; the lowest part of the hemispheres, directly above the foramen magnum. PICA tonsillomedullary and telovelotonsillar segments run along the caudal tonsil and through the cerebellomedullary fissure.",
   "Posterior lobe function; limb deficits are ipsilateral to the lesion.",
   "Tonsillar herniation compresses the medulla (apnea, bradycardia, hypertension) and can block fourth-ventricle outflow causing obstructive hydrocephalus; LP is contraindicated if posterior fossa mass effect is suspected.",
   "Elevated in the midline suboccipital approach to reach the cerebellomedullary fissure; Chiari I decompression extends C1 laminectomy to the lowest point of tonsillar descent.")
oe("Wing of central lobule", U7, "",
   "Hemispheric wing of the vermian central lobule (II-III); bounded caudally by the preculminate fissure.",
   "Anterior lobe sensorimotor coordination.", "",
   "Petrosal surface landmark.")

# ---------- Q8 White matter tracts ----------
oe("Superior longitudinal fasciculus I", U8,
   "Association tract running dorsomedially in the superior frontal gyrus white matter, next to the cingulum; links SPL/precuneus to SFG, SMA and dorsal premotor cortex.",
   "Hard to separate from the cingulum on tractography.",
   "Higher motor control, spatial attention to body/limbs and working memory.",
   "Injury causes problems starting/controlling movements (SMA-like) and mild attention/working-memory deficits.", "")
oe("Superior longitudinal fasciculus II", U8,
   "Association tract running deep in the middle frontal gyrus; links angular gyrus/IPL to DLPFC and the frontal eye field (area 8).",
   "Its ventral frontal reach tends to be underestimated on tractography.",
   "Visuospatial attention and spatial working memory.",
   "Right-sided injury causes hemispatial neglect.", "")
oe("Superior longitudinal fasciculus III", U8,
   "Association tract running ventrolaterally in the frontoparietal operculum; links supramarginal gyrus to pars opercularis/ventral premotor cortex, next to the arcuate fasciculus.",
   "Separable from SLF II by microstructure; CSD tractography beats DTI at this crossing.",
   "Left: articulation and phonological working memory. Right: visuospatial/praxis.",
   "Left injury: articulation problems, conduction-type deficits. Right injury: neglect.",
   "Intraoperative direct subcortical stimulation remains the gold standard for SLF III/arcuate mapping.")
oe("Inferior longitudinal fasciculus", U8,
   "Association tract in the ventral temporal white matter, lateral/inferior to the optic radiation; links occipital extrastriate cortex to the temporal pole and fusiform/medial temporal cortex.",
   "Runs close to the Meyer loop.",
   "Object/face recognition, reading, visual memory and emotion.",
   "Injury causes visual agnosia, prosopagnosia (often right), alexia (left) and visual amnesia.",
   "Main risk in temporal lobectomy and basal temporal approaches.")
oe("Middle longitudinal fasciculus", U8,
   "Association tract in the superior temporal gyrus, medial to the arcuate fasciculus and lateral to the IFOF; links temporal pole/STG to angular gyrus, SPL and precuneus.",
   "Anatomy is still debated; often spared in stimulation mapping.",
   "Auditory/language processing; the 'where' stream of vision/hearing.",
   "Deficits after resection are subtle or uncertain; the tract seems to have redundancy.", "")
oe("Frontal aslant tract", U8,
   "Association tract running obliquely in the frontal lobe; links pars opercularis/triangularis (IFG) to pre-SMA/SMA and anterior cingulate.",
   "Often the posterior/medial resection boundary in frontal gliomas.",
   "Left: speech initiation, verbal fluency (stuttering). Right: inhibitory control and conflict monitoring.",
   "Left injury: transient mutism/non-fluency and SMA syndrome. Right injury: executive dysfunction.",
   "Map with subcortical stimulation in frontal glioma surgery.")
_CP_REL = "Corticocerebellar circuit: layer V cortex to ipsilateral basilar pontine nuclei, then crossed pontocerebellar fibers via the middle cerebellar peduncle."
_CP_FN = "Corticocerebellar motor timing, oculomotor/visual guidance and cognition."
_CP_PEARL = "Injury causes ataxia and dysmetria; crossed cerebellar diaschisis occurs after supratentorial lesions."
_CP_SURG = "Part of brainstem tractography atlases for safe entry zones; in the pons these fibers mix with the corticospinal tract."
oe("Corticopontine tract (frontal)", U8,
   "Frontopontine fibers from frontal areas 4, 6, 8, 9/10/46 via the anterior limb of the internal capsule and medial third of the crus cerebri, ending medially in the pons.",
   _CP_REL, _CP_FN,
   _CP_PEARL + " Frontopontine loss may contribute to the cerebellar cognitive-affective syndrome.", _CP_SURG)
oe("Corticopontine tract (parietal)", U8,
   "Parietopontine fibers from parietal areas 3/1/2, 5, 7 via the retrolenticular/sublenticular internal capsule and lateral third of the crus cerebri, ending centrally/caudally in the pons.",
   _CP_REL, _CP_FN, _CP_PEARL, _CP_SURG)
oe("Corticopontine tract (occipital)", U8,
   "Occipitopontine fibers mainly from area 19 via the retrolenticular/sublenticular internal capsule and lateral third of the crus cerebri, ending laterally/rostrally in the pons.",
   _CP_REL, _CP_FN, _CP_PEARL, _CP_SURG)
_CS_DEF = ("Corticostriatal projection fibers from nearly the whole cortex to the ipsilateral striatum "
           "(some cross via the corpus callosum), through the external/internal capsule and subcallosal fasciculus. "
           "Topography: associative (DLPFC) to caudate head, sensorimotor to putamen, orbitofrontal/limbic to ventral striatum/nucleus accumbens.")
_CS_FN = "Input stage of the basal ganglia loops: action selection, habit learning and reward."
_CS_PEARL = "Degenerates early in Huntington disease; involved in OCD, Parkinson disease and addiction; caudate/subcallosal injury can cause abulia."
_CS_SURG = "Subcallosal fasciculus injury in deep frontal surgery causes non-fluency/akinetic mutism; relevant to ventral capsule/ventral striatum (ALIC) DBS for OCD/depression."
oe("Corticostriatal tract (anterior)", U8, "Anterior subdivision of the corticostriatal projection. " + _CS_DEF, "", _CS_FN, _CS_PEARL, _CS_SURG)
oe("Corticostriatal tract (posterior)", U8, "Posterior subdivision of the corticostriatal projection. " + _CS_DEF, "", _CS_FN, _CS_PEARL, _CS_SURG)
oe("Corticostriatal tract (superior)", U8, "Superior subdivision of the corticostriatal projection. " + _CS_DEF, "", _CS_FN, _CS_PEARL, _CS_SURG)
oe("Nucleus accumbens", U8, "",
   "Ventral striatum target of orbitofrontal/limbic corticostriatal fibers.",
   "Reward-related basal ganglia loop input (action selection, habit learning, reward).",
   "Involved in addiction and OCD circuitry.",
   "Ventral capsule/ventral striatum (ALIC) DBS region for OCD/depression.")
oe("Dentatorubrothalamic tract", U8,
   "Dentate nucleus to superior cerebellar peduncle, decussation of Wernekinck, past/through the contralateral red nucleus to thalamic Vim (VLp), then M1, SMA and prefrontal cortex; a smaller uncrossed bundle reaches more posterior/medial thalamic nuclei.",
   "Densest projections to M1 and superior frontal gyrus; topography within the superior cerebellar peduncle.",
   "Motor coordination and cognition.",
   "Injury causes ataxia, intention tremor and Holmes tremor; proximal SCP/DRTT injury is linked to cerebellar mutism syndrome (up to 25% of children after cerebellar tumor resection).",
   "Target of tractography-guided DBS/MRgFUS for essential tremor; check crossed vs uncrossed streamline rendering in planning software.")
oe("Medial lemniscus", U8,
   "Dorsal column nuclei to internal arcuate fibers (crossing in the medulla), ascending in the paramedian medulla, pontine tegmentum behind the transverse pontine fibers, then lateral midbrain to VPL/VPM and postcentral gyrus.",
   "Runs alongside the corticospinal tract in the corona radiata.",
   "Fine touch, vibration and proprioception.",
   "Contralateral proprioception/vibration loss and sensory ataxia; part of the medial medullary (Dejerine) syndrome.",
   "Key structure to avoid with brainstem safe entry zones; monitored with SSEPs during surgery.")
oe("Reticulospinal tract", U8,
   "Pontine (medial) fibers descend ipsilaterally in the ventral funiculus; medullary (lateral) fibers descend bilaterally in the lateral funiculus; cortical input from premotor cortex/SMA via the corticoreticular pathway.",
   "Hard to track because of reticular-formation fiber crossings.",
   "Posture, axial/proximal limb tone and locomotion; pontine fibers facilitate extensors, medullary fibers inhibit them.",
   "Gait/postural instability; unbalanced overactivity after corticospinal injury drives post-stroke spasticity, and it serves as a recovery substrate.",
   "Corticoreticular pathway tractography predicts gait recovery after stroke.")

# ---------- Q9 Cranial nerves ----------
oe("Trochlear nerve (IV)", U9,
   "Only nerve to leave the dorsal brainstem (below the inferior colliculus), crossing to the opposite side; wraps around the brainstem in the ambient cistern, runs along the free tentorial edge, then in the lateral cavernous sinus wall above V1 to the superior orbital fissure (outside the annulus).",
   "Long, thin, fragile nerve along the tentorial edge and cavernous sinus wall.",
   "Superior oblique: moves the eye down and inward and intorts it.",
   "Injury causes vertical double vision and a compensatory head tilt.",
   "At risk when the tentorium is cut (subtemporal/petrosal approaches), in pineal/tentorial surgery and in lateral cavernous sinus wall dissection.")
oe("Sensory root of trigeminal nerve", U9,
   "Leaves the mid-lateral pons, crosses the cerebellopontine/prepontine cistern and enters Meckel's cave through the porus trigeminus to form the Gasserian ganglion; within the root, V3 fibers lie ventrolateral and V1 fibers dorsomedial.",
   "Porus trigeminus is bounded by the superior petrosal sinus above and inferior petrosal sinus below.",
   "Touch, pain and proprioception from the face.",
   "Main site of vascular compression in trigeminal neuralgia.",
   "Microvascular decompression via retrosigmoid approach; the triangular plexus is the percutaneous rhizotomy target; trigeminal schwannomas can span posterior fossa, middle fossa and extracranial space.")
oe("Motor root of trigeminal nerve", U9,
   "Small medial root running beneath the Gasserian ganglion without joining it, exiting via the foramen ovale merged with V3.",
   "Bypasses the ganglion (unlike the sensory root).",
   "Muscles of mastication, tensor tympani, tensor veli palatini, mylohyoid and anterior belly of digastric.",
   "Injury causes the jaw to deviate toward the weak side on opening.",
   "Can be spared in selective sensory rhizotomy.")
oe("Ophthalmic nerve", U9,
   "V1: lateral cavernous sinus wall, splitting into lacrimal, frontal and nasociliary branches, exiting via the superior orbital fissure; its tentorial nerve (of Arnold) supplies tentorium and venous sinuses.",
   "Runs with CN IV in the lateral cavernous sinus wall.",
   "Upper face, scalp to the coronal suture, cornea (corneal reflex afferent), most of the dura and intracranial vessels.",
   "Loss of corneal sensation risks neurotrophic keratopathy; main pain pathway for headache.",
   "Exposed in extradural supraorbital approaches and cavernous sinus wall peeling.")
oe("Maxillary nerve", U9,
   "V2: lowest part of the cavernous sinus wall, exiting via the foramen rotundum to the pterygopalatine fossa, then inferior orbital fissure, ending as the infraorbital nerve.",
   "Key landmark with the vidian nerve toward the petrous ICA and Meckel's cave.",
   "Midface, upper teeth, palate, nasal mucosa and sinuses.",
   "A route for perineural tumor spread (e.g. adenoid cystic carcinoma).",
   "Follow V2 and the vidian nerve in endoscopic transpterygoid approaches to reach the petrous ICA and Meckel's cave.")
oe("Anterior division of mandibular nerve", U9,
   "Anterior trunk of V3 (mandibular nerve): small trunk in the infratemporal fossa after the foramen ovale (V3 is extradural from the start, passing between tensor veli palatini and lateral pterygoid).",
   "V3 landmark with foramen spinosum/middle meningeal artery and GSPN (Kawase triangle).",
   "Motor: masseteric, deep temporal and lateral pterygoid nerves. Only sensory branch: buccal nerve.", "",
   "Landmark in subtemporal/anterior petrosal approaches.")
oe("Posterior division of mandibular nerve", U9,
   "Posterior trunk of V3 (mandibular nerve): large trunk in the infratemporal fossa after the foramen ovale.",
   "V3 landmark with foramen spinosum/middle meningeal artery and GSPN (Kawase triangle).",
   "Sensory: auriculotemporal, lingual and inferior alveolar nerves. Only motor branch: nerve to mylohyoid (from the inferior alveolar nerve).",
   "Auriculotemporal involvement: Frey syndrome after parotidectomy.",
   "Landmark in subtemporal/anterior petrosal approaches.")
oe("Buccal nerve", U9,
   "Long buccal nerve: passes between the two heads of lateral pterygoid, then along the anterior ramus and over buccinator (infratemporal fossa).",
   "Only sensory branch of the anterior trunk of V3.",
   "Sensation from cheek skin, buccal mucosa and buccal gingiva of the lower molars (it does not supply buccinator - CN VII does).",
   "Injury in third-molar and ramus surgery; needs a separate block.", "")
oe("Lingual nerve", U9,
   "Leaves about 8 mm below the foramen ovale, medial/anterior to the inferior alveolar nerve; picks up the chorda tympani, runs between medial pterygoid and the ramus, lies against the lingual cortex at the third molar and loops under the submandibular duct.",
   "Posterior trunk of V3 branch; joined by chorda tympani.",
   "General sensation to the anterior two-thirds of the tongue and lingual gingiva; taste and submandibular/sublingual secretion via chorda tympani.",
   "At risk in third-molar removal, submandibular gland surgery and intubation.", "")
oe("Inferior alveolar nerve", U9,
   "Lies behind the lingual nerve, gives off the nerve to mylohyoid, enters the mandibular foramen (lingula) and canal, ending as the mental nerve.",
   "Posterior trunk of V3 branch; motor branch to mylohyoid/anterior digastric.",
   "Lower teeth, lip and chin sensation; motor to mylohyoid and anterior belly of digastric.",
   "Injury causes lip numbness; at risk in IAN block, third-molar surgery, implants, sagittal split osteotomy and mandibulectomy.", "")
oe("Vagus nerve (X)", U9,
   "Cisternal segment: rootlets leave the postolivary sulcus and cross the cerebellomedullary cistern with IX and XI (PICA loops between the rootlets), exiting via the jugular foramen (pars vascularis, behind IX); superior ganglion inside the foramen, inferior (nodose) ganglion below.",
   "Crosses the cerebellomedullary cistern with CN IX and XI.",
   "Pharynx, larynx and soft palate (except tensor veli palatini); ear/dura sensation; parasympathetic supply to thoracic and abdominal organs.",
   "A high lesion causes palate weakness, vocal cord paralysis and swallowing problems; Vernet syndrome is IX-XI palsy.",
   "At risk in retrosigmoid/far-lateral approaches and jugular foramen tumors (paraganglioma, schwannoma, meningioma); neuromonitoring needed.")
oe("Accessory nerve (XI)", U9,
   "Spinal root (C1-C5 ventral horn) rises through the foramen magnum and joins the cranial root (nucleus ambiguus), exiting via the jugular foramen (pars vascularis) to the posterior triangle.",
   "Rootlets organized top to bottom: C1 sternal SCM, C2 clavicular SCM, C3 and below trapezius; the cranial root contributes to the vocal cords.",
   "Sternocleidomastoid and upper trapezius.",
   "Most commonly injured iatrogenically in posterior triangle lymph node biopsy or neck dissection, causing shoulder drop and pain.",
   "At risk in far-lateral/foramen magnum surgery.")

# ---------- Q10 Planum / Heschl / Jensen / collateral ----------
oe("Sulcus interm prim-Jensen", U10,
   "Intermediate sulcus of Jensen in the inferior parietal lobule, branching downward from the intraparietal sulcus between the supramarginal and angular gyri, just above the end of the posterior superior temporal sulcus.",
   "Near the arcuate fasciculus.",
   "On the dominant side, part of the temporoparietal language network (phonological and semantic processing, reading and writing).",
   "Language is left-dominant in about 94-96% of right-handers and 76-78% of left-handers; temporal lobe epilepsy shifts the pattern.",
   "Landmark for posterior temporoparietal language cortex in posterior temporal and insular/opercular approaches; avoid cortex/corridors here on the dominant side, map awake if work is required.")
oe("Posterior transverse collateral sulcus", U10, "",
   "Basal temporal transverse branch crossing the back of the collateral sulcus, about 50 +/- 16 mm behind the anterior transverse collateral sulcus; the collateral sulcus indents the temporal horn floor as the collateral eminence.",
   "Borders the posterior parahippocampal and fusiform gyri (visual association and ventral temporal areas, including the basal temporal language area in some patients).",
   "Not eloquent for language itself.",
   "Posterior limit for subtemporal or basal amygdalohippocampectomy; going further back risks the Meyer loop/optic radiation, basal temporal language area and PCA-territory structures.")

FIELDS = ["definition", "relations", "function", "clinical_pearl", "surgical_note"]

def classify(entry):
    n = sum(1 for f in FIELDS if str(entry.get(f, "")).strip())
    if n == 0:
        return "empty"
    if n >= 3:
        return "full"
    return "auto"

def stats_of(by_id, nodes):
    s = {"full": 0, "auto": 0, "empty": 0, "core_full": 0, "core_auto": 0, "core_empty": 0}
    for bid, e in by_id.items():
        k = classify(e)
        s[k] += 1
        if nodes.get(str(bid), {}).get("core"):
            s[f"core_{k}"] += 1
    return s

def main():
    data = json.load(open(SRC))
    manifest = json.load(open(f"{APP}/public/models/manifest.json"))
    nodes = {str(n["id"]): n for n in manifest["nodes"]}
    by_id = data["byId"]
    before_meta = dict(data["meta"]["stats"])
    before = stats_of(by_id, nodes)

    if not os.path.exists(BACKUP):
        shutil.copy(SRC, BACKUP)
        print(f"backup written: {BACKUP}")

    enriched, defonly_enriched, unmatched = [], [], []
    by_label = {}
    for bid, e in by_id.items():
        by_label.setdefault(e.get("label", ""), []).append(bid)

    for label, (url, definition, relations, function, pearl, surg) in E.items():
        bids = by_label.get(label)
        if not bids:
            unmatched.append(label)
            continue
        new = {"definition": definition, "relations": relations, "function": function,
               "clinical_pearl": pearl, "surgical_note": surg}
        for bid in bids:
            e = by_id[bid]
            was_empty = classify(e) == "empty"
            was_defonly = bool(str(e.get("definition", "")).strip()) and all(
                not str(e.get(f, "")).strip() for f in FIELDS[1:])
            if was_empty:
                for f in FIELDS:
                    e[f] = new[f]
                e["oe_url"] = url
                enriched.append(bid)
            elif was_defonly:
                for f in FIELDS[1:]:
                    if not str(e.get(f, "")).strip() and new[f]:
                        e[f] = new[f]
                e["oe_url"] = url
                defonly_enriched.append(bid)
            else:
                # Lesson-curated full entry: leave untouched (should not happen for E labels)
                print(f"SKIP (already full): {label} id={bid}")

    after = stats_of(by_id, nodes)
    still_empty = sorted({e.get("label", "") for e in by_id.values() if classify(e) == "empty"})
    oe_count = sum(1 for e in by_id.values() if e.get("oe_url"))

    data["meta"]["source"] = ("brain-anatomy-1..6 lessons + taxonomy + OpenEvidence Q1-Q10 "
                              "distillations (2026-11-29, oe-batch1/2-notes.md)")
    data["meta"]["stats"] = after
    data["meta"]["oe_enriched"] = {
        "date": "2026-11-29",
        "entries_with_oe_url": oe_count,
        "empty_filled": len(enriched),
        "definition_only_enriched": len(defonly_enriched),
        "oe_urls": sorted({v[0] for v in E.values()}),
    }
    json.dump(data, open(SRC, "w"), ensure_ascii=False, indent=1)

    print("BEFORE (original meta stats):", json.dumps(before_meta))
    print("BEFORE (>=3-field rule):    ", json.dumps(before))
    print("AFTER  (>=3-field rule):    ", json.dumps(after))
    print(f"empty entries filled: {len(enriched)} | definition-only enriched: {len(defonly_enriched)} | entries with oe_url: {oe_count}")
    print(f"unmatched E labels: {unmatched}")
    print(f"still-empty unique labels ({len(still_empty)}): {still_empty}")
    print(f"wrote {SRC} ({os.path.getsize(SRC)} bytes)")

if __name__ == "__main__":
    main()
