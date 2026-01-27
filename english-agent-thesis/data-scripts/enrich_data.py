import pandas as pd
import nltk
from nltk.corpus import wordnet
import lemminflect # 权威变形库

# 读取爬虫抓下来的原始数据
try:
    df = pd.read_csv('primary_school_vocab.csv')
except FileNotFoundError:
    print("❌ 没找到 primary_school_vocab.csv，请先运行爬虫脚本！")
    exit()

print("🚀 开始利用 WordNet 权威词库补全：变形、释义、同义、反义、关联词...")

# 准备新列的容器
morphologies = []
english_meanings = []
synonyms_list = []
antonyms_list = []
related_list = []

for index, row in df.iterrows():
    word = str(row['word']).lower()
    
    # === 1. 自动生成变形 (Morphology) ===
    forms = []
    try:
        # 名词找复数
        lemma = lemminflect.getLemma(word, upos='NOUN') 
        plural = lemminflect.getInflection(lemma, tag='NNS')
        if plural and plural[0] != word:
            forms.append(f"pl. {plural[0]}")
        # 动词找过去式
        lemma_v = lemminflect.getLemma(word, upos='VERB') 
        past = lemminflect.getInflection(lemma_v, tag='VBD')
        if past and past[0] != word:
            forms.append(f"pt. {past[0]}")
    except:
        pass
    morphologies.append("; ".join(forms))

    # === 2. 挖掘 WordNet 语义网络 ===
    meaning_en = "暂无"
    my_synonyms = set()
    my_antonyms = set()
    my_related = set() # 存放上位词 (Hypernyms)，例如 apple -> fruit
    
    synsets = wordnet.synsets(word)
    if synsets:
        # 2.1 获取英文释义 (取第一个最常用的)
        meaning_en = synsets[0].definition()
        
        # 遍历前3个常用义项，挖掘关系
        for syn in synsets[:3]:
            # --- 找同义词 ---
            for lemma in syn.lemmas():
                name = lemma.name().replace('_', ' ')
                if name.lower() != word:
                    my_synonyms.add(name)
                
                # --- 找反义词 ---
                if lemma.antonyms():
                    for ant in lemma.antonyms():
                        my_antonyms.add(ant.name().replace('_', ' '))
            
            # --- 找关联词 (上位词 Hypernyms) ---
            # 例如: apple 的上位词是 edible_fruit, produce
            for hyper in syn.hypernyms():
                for lemma in hyper.lemmas():
                    name = lemma.name().replace('_', ' ')
                    # 过滤掉太抽象的词 (如 entity, object)
                    if name not in ['entity', 'physical entity', 'object', 'whole']:
                        my_related.add(name)

    # 存入列表 (限制数量，防止太多小学生学不过来，每种取前3-5个)
    english_meanings.append(meaning_en)
    synonyms_list.append(", ".join(list(my_synonyms)[:4])) # 同义词取前4
    antonyms_list.append(", ".join(list(my_antonyms)[:4])) # 反义词取前4
    related_list.append(", ".join(list(my_related)[:4]))   # 关联词取前4

    if (index + 1) % 50 == 0:
        print(f"进度: {index + 1} / {len(df)} ...")

# === 3. 写入 DataFrame ===
df['morphology'] = morphologies
df['meaning_en'] = english_meanings
df['synonyms'] = synonyms_list   # 新增：同义词列
df['antonyms'] = antonyms_list   # 新增：反义词列
df['related'] = related_list     # 新增：关联词列

# 填补其他默认值
df['pragmatic_tag'] = df.get('pragmatic_tag', pd.Series(['General']*len(df))).fillna('General')
df['concept_img'] = '/images/cards/default.png'
df['collocation'] = df.get('collocation', pd.Series(['']*len(df))).fillna('')

# 保存
output_file = 'final_vocab.csv'
df.to_csv(output_file, index=False, encoding='utf-8-sig')

print(f"\n🎉 完美！数据已包含同义/反义/关联词，保存为: {output_file}")
print("快打开 Excel 看看 antonyms 和 related 这一列吧！")